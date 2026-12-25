import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { splitParts } from '../../editorial/split.ts';
import type { Names } from '../../words.ts';
import { changeEntry, getEntry, history } from '../entries.ts';
import { eventsBySuggestion } from '../events.ts';
import { freshDb } from '../test/db.ts';
import { agree, reject } from './decisions.ts';
import { confirmEntry, editEntry, rejectEntry, splitEntry } from './direct.ts';
import { proposalOf } from './proposal.ts';
import { getSuggestion, openSuggestion, withdrawSuggestion } from './suggestions.ts';
import {
	as,
	CARA,
	chainOk,
	count,
	ED,
	EVE,
	fails,
	OWNER,
	proposal,
	reset,
	REV,
	review,
	seed,
	word
} from './test/fixtures.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(() => reset(db));

const DAY = { now: () => '2026-12-01T10:00:00.000Z' };
const confirmed = () => seed(db, word('aγula', { status: 'checked', reviews: [review()] }));
const twoWords = (over = {}) => seed(db, word('aγula', { cyrillic: ['уул', 'агуул'], ...over }));

describe('editEntry', () => {
	it('changes the words at once, with the editor’s confirmation and the reason', async () => {
		const id = await seed(db, word('aγula'));
		const out = await editEntry(
			db,
			as(ED),
			id,
			{
				proposal: proposal('aγula', { pos: ['noun'] }),
				confirm: true,
				reason: 'a noun',
				version: 1
			},
			DAY
		);
		expect(out).toEqual({ state: 'applied', id, version: 2 });
		expect((await getEntry(db, id))?.word).toEqual({
			id,
			...proposal('aγula', { pos: ['noun'] }),
			status: 'checked',
			reviews: [review(ED, '2026-12-01')]
		});
		expect((await history(db, id))[0]).toMatchObject({
			type: 'word.edit',
			actor: ED,
			reason: 'a noun'
		});
		expect(await count(db, 'suggestions')).toBe(0);
	});

	it('takes back what the editor said of an entry they no longer confirm, and nobody else’s word', async () => {
		const both = [review(OWNER), review(ED)];
		const id = await seed(db, word('aγula', { status: 'checked', reviews: both }));
		const noun = { proposal: proposal('aγula', { pos: ['noun'] }), reason: 'not sure' };
		await editEntry(db, as(OWNER), id, { ...noun, confirm: false, version: 1 });
		expect((await getEntry(db, id))?.word).toMatchObject({
			status: 'checked',
			reviews: [review(ED)]
		});
		await editEntry(db, as(ED), id, { ...noun, confirm: false, version: 2 });
		const { status, reviews } = (await getEntry(db, id))!.word;
		expect([status, reviews]).toEqual(['unchecked', undefined]);
	});

	it('keeps who confirmed the entry while it is written the same, and nobody once it is not', async () => {
		const id = await confirmed();
		const edit = (over: object, version: number) =>
			editEntry(
				db,
				as(OWNER),
				id,
				{ proposal: proposal('aγula', over), confirm: false, reason: 'r', version },
				DAY
			);
		await seed(db, word('dalai'));
		const by = await seed(db, word('ger', { status: 'checked', reviews: [review(ED)] }));
		await editEntry(db, as(OWNER), by, {
			proposal: proposal('ger', { kind: 'form' }),
			confirm: true,
			reason: 'r',
			version: 1
		});
		expect((await getEntry(db, by))?.word.reviews).toMatchObject([{ by: ED }, { by: OWNER }]);
		await editEntry(db, as(OWNER), by, {
			proposal: proposal('ger', { kind: 'form', cyrillic: ['гэр'] }),
			confirm: false,
			reason: 'r',
			version: 2
		});
		expect((await getEntry(db, by))?.word).toMatchObject({ status: 'unchecked' });
		await edit({ cyrillic: ['агуул'] }, 1);
		expect((await getEntry(db, id))?.word.reviews).toBeUndefined();
		await chainOk(db);
	});

	it('refuses below editor, without a passkey, without a reason, stale or unchanged', async () => {
		const id = await seed(db, word('aγula'));
		const input = {
			proposal: proposal('aγula'),
			confirm: true,
			reason: 'r',
			version: 1
		};
		expect((await fails(editEntry(db, as(REV), id, input))).code).toBe('forbidden');
		expect((await fails(editEntry(db, as(CARA), id, input))).code).toBe('forbidden');
		expect((await fails(editEntry(db, as(ED, { passkeyFresh: false }), id, input))).code).toBe(
			'forbidden'
		);
		expect(await fails(editEntry(db, as(ED), id, { ...input, reason: '  ' }))).toEqual({
			code: 'invalid',
			problems: ['reason is required']
		});
		expect((await fails(editEntry(db, as(ED), id, { ...input, version: 3 }))).code).toBe('stale');
		expect((await fails(editEntry(db, as(ED), id, { ...input, confirm: false }))).code).toBe(
			'unchanged'
		);
		expect(
			(
				await fails(
					editEntry(db, as(ED), id, { ...input, proposal: proposal('aγula', { roman: 'ger' }) })
				)
			).problems
		).toEqual(['roman does not spell bichig']);
		expect((await fails(editEntry(db, as(ED), 9, input))).code).toBe('not-found');
		expect((await getEntry(db, id))?.version).toBe(1);
	});
});

describe('the fields of a name', () => {
	const orkhon = { cyrillic: ['Орхон'], names: ['aimag', 'river'] as Names[] };
	/** Of one name twice, the second another spelling of the first and in an aimag. */
	const places = async () => {
		const inside = await seed(db, word('bulγan', { cyrillic: ['Булган'], names: ['aimag'] }));
		const lead = await seed(db, word('orqon', orkhon));
		const more = { short: ['ОА'], en: 'Orkhon', within: { river: [inside] }, variantOf: lead };
		const id = await seed(db, word('orqun', { ...orkhon, ...more }));
		return { id, lead, more };
	};
	const base = { confirm: true, reason: 'r', version: 1 } as const;
	const wordNow = async (id: number) => (await getEntry(db, id))!.word;

	it('stay through an edit that does not say them, and go when it says they do', async () => {
		const { id, more } = await places();
		const typed = proposal('orqun', { cyrillic: ['Орхон', 'Орхон гол'], kind: 'name' });
		await editEntry(db, as(ED), id, { ...base, proposal: typed });
		expect(await wordNow(id)).toMatchObject({ ...typed, ...more, names: orkhon.names });

		const emptied = { ...typed, names: ['aimag'], short: undefined, en: undefined };
		await editEntry(db, as(ED), id, { ...base, version: 2, proposal: emptied });
		const { short, en, ...rest } = await wordNow(id);
		expect([short, en]).toEqual([undefined, undefined]);
		expect(rest).toMatchObject({ names: orkhon.names, within: more.within });

		const person = { ...typed, names: ['person'] };
		await editEntry(db, as(ED), id, { ...base, version: 3, proposal: person });
		expect(await wordNow(id)).toMatchObject({ names: ['person'], variantOf: more.variantOf });
		expect((await wordNow(id)).within).toBeUndefined();
		await chainOk(db);
	});

	it('leave a place out of itself once it is no longer several', async () => {
		const names = ['aimag', 'soum'] as Names[];
		const id = await seed(db, word('bulγan', { cyrillic: ['Булган'], names }));
		const { word: made } = (await getEntry(db, id))!;
		const doc = { ...made, within: { soum: [id] } };
		await changeEntry(db, { type: 'word.edit', actor: ED, id, doc, reason: 'r' });
		const typed = proposal('bulγan', { cyrillic: ['Булган'], names: ['aimag'], en: 'Bulgan' });
		await editEntry(db, as(ED), id, { ...base, version: 2, proposal: typed });
		expect(await wordNow(id)).toMatchObject({ names, within: { soum: [id] }, en: 'Bulgan' });
		await editEntry(db, as(ED), id, {
			...base,
			version: 3,
			proposal: { ...typed, names: ['soum'] }
		});
		expect(await wordNow(id)).toMatchObject({ names: ['soum'], en: 'Bulgan' });
		expect((await wordNow(id)).within).toBeUndefined();
	});

	it('lose the leading spelling when the entry is rejected, at once or by two editors', async () => {
		const { id, lead, more } = await places();
		await rejectEntry(db, as(ED), id, { reason: 'dup', version: 1, replacedBy: lead });
		expect(await wordNow(id)).toMatchObject({ status: 'rejected', within: more.within });
		expect((await wordNow(id)).variantOf).toBeUndefined();

		const checked = { status: 'checked' as const, reviews: [review()], variantOf: lead };
		const other = await seed(db, word('orqun', { ...orkhon, ...checked }));
		const out = await rejectEntry(db, as(ED), other, { reason: 'dup', version: 1 });
		if (out.state !== 'pending') throw new Error(out.state);
		await agree(db, as(EVE), out.suggestionId);
		expect(await wordNow(other)).toMatchObject({ status: 'rejected', names: orkhon.names });
		expect((await wordNow(other)).variantOf).toBeUndefined();
	});

	it('go to the parts of a split, the leading spelling to the part that is its word', async () => {
		const { id, lead, more } = await places();
		const two = proposal('orqun', { cyrillic: ['Орхон', 'Орхон гол'], kind: 'name' });
		await editEntry(db, as(ED), id, { ...base, proposal: two });
		const pick = { move: ['Орхон'], moveMisspellings: [], kind: 'word', pos: [] } as const;
		const parts = splitParts(proposalOf(await wordNow(id)), pick);
		const out = await splitEntry(db, as(ED), id, { ...base, ...parts, version: 2 });
		if (out.state !== 'applied') throw new Error(out.state);
		const { variantOf, ...kept } = await wordNow(id);
		expect(variantOf).toBeUndefined();
		expect(kept).toMatchObject({ cyrillic: ['Орхон гол'], names: orkhon.names, en: more.en });
		const made = await wordNow(out.into!);
		expect(made).toMatchObject({ cyrillic: ['Орхон'], names: orkhon.names, variantOf: lead });
		expect(made).toMatchObject({ within: more.within });
		await chainOk(db);
	});
});

describe('confirmEntry', () => {
	const confirm = (by: number, id: number, version: number, over = {}) =>
		confirmEntry(db, as(by, over), id, { version }, DAY);

	it('counts each editor once, and at three the entry is verified', async () => {
		const id = await seed(db, word('aγula'));
		expect(await confirm(ED, id, 1)).toEqual({ state: 'applied', id, version: 2 });
		expect((await getEntry(db, id))?.word).toMatchObject({
			status: 'checked',
			reviews: [review(ED, '2026-12-01')]
		});
		expect((await fails(confirm(ED, id, 2))).code).toBe('unchanged');
		// Another editor has confirmed it, but this changes nothing they said.
		await confirm(EVE, id, 2);
		expect((await getEntry(db, id))?.word.status).toBe('checked');
		await confirm(OWNER, id, 3);
		const { word: made } = (await getEntry(db, id))!;
		expect(made).toMatchObject({ ...proposal('aγula'), status: 'verified' });
		expect(made.reviews?.map((r) => r.by)).toEqual([ED, EVE, OWNER]);
		expect((await history(db, id))[0]).toMatchObject({ type: 'word.confirm', actor: OWNER });
		expect(await count(db, 'suggestions')).toBe(0);
		await chainOk(db);
	});

	it('puts an editor’s own look in place of a rule they confirmed it by', async () => {
		const byRule = { ...review(ED), basis: 'rule' as const };
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [byRule] }));
		await confirm(ED, id, 1);
		expect((await getEntry(db, id))?.word).toMatchObject({
			status: 'checked',
			reviews: [review(ED, '2026-12-01')]
		});
	});

	it('is an editor’s, with a fresh passkey, of the version looked at, and of no rejected entry', async () => {
		const id = await seed(db, word('aγula'));
		expect((await fails(confirm(REV, id, 1))).code).toBe('forbidden');
		expect((await fails(confirm(CARA, id, 1))).code).toBe('forbidden');
		expect((await fails(confirm(ED, id, 1, { passkeyFresh: false }))).code).toBe('forbidden');
		expect((await fails(confirm(ED, id, 2))).code).toBe('stale');
		expect((await fails(confirm(ED, 99, 1))).code).toBe('not-found');
		await rejectEntry(db, as(ED), id, { reason: 'r', version: 1 });
		expect((await fails(confirm(EVE, id, 2))).code).toBe('state');
	});
});

describe('rejectEntry', () => {
	it('rejects an entry for its replacement, which must be live', async () => {
		const a = await seed(db, word('aγula'));
		const b = await seed(db, word('aγula', { kind: 'form' }));
		expect(
			(await fails(rejectEntry(db, as(ED), a, { replacedBy: 9, reason: 'dup', version: 1 })))
				.problems
		).toEqual(['replacedBy 9, which does not exist']);
		expect(
			(await fails(rejectEntry(db, as(ED), a, { replacedBy: a, reason: 'dup', version: 1 })))
				.problems
		).toEqual(['an entry cannot replace itself']);
		await rejectEntry(db, as(ED), a, { replacedBy: b, reason: 'dup', version: 1 });
		expect((await getEntry(db, a))?.word).toMatchObject({
			status: 'rejected',
			replacedBy: b,
			reviews: [{ by: ED }]
		});
		expect(
			(await fails(rejectEntry(db, as(ED), a, { replacedBy: b, reason: 'again', version: 2 }))).code
		).toBe('unchanged');
		// Edited back, the replacement goes: replacedBy is only on rejected entries. Who found it
		// wrong has not said it is right.
		await editEntry(db, as(ED), a, {
			proposal: proposal('aγula'),
			confirm: false,
			reason: 'back',
			version: 2
		});
		const back = (await getEntry(db, a))!.word;
		expect([back.status, back.replacedBy, back.reviews]).toEqual([
			'unchecked',
			undefined,
			undefined
		]);
		await chainOk(db);
	});
});

describe('splitEntry', () => {
	it('keeps one word and makes a new entry of the other, in one batch', async () => {
		const id = await twoWords();
		const out = await splitEntry(
			db,
			as(ED),
			id,
			{
				keep: proposal('aγula'),
				into: proposal('aγula', { cyrillic: ['агуул'] }),
				reason: 'two words',
				version: 1
			},
			DAY
		);
		expect(out).toEqual({ state: 'applied', id, version: 2, into: id + 1 });
		const into = await getEntry(db, id + 1);
		const both = { status: 'checked', reviews: [review(ED, '2026-12-01')] };
		expect(into?.word).toMatchObject({ cyrillic: ['агуул'], ...both });
		expect((await getEntry(db, id))?.word).toMatchObject({ cyrillic: ['уул'], ...both });
		const [create] = await history(db, id + 1);
		expect(create).toMatchObject({ type: 'word.create', data: { from: id }, reason: 'two words' });
		expect((await history(db, id))[0]).toMatchObject({
			type: 'word.split',
			data: { into: id + 1 }
		});
		expect(create.id).toBe((await history(db, id))[0].id + 1);
		await chainOk(db);
	});

	it('refuses a headword in both parts, one headword, a rejected entry or a reviewer', async () => {
		const id = await twoWords();
		const input = {
			keep: proposal('aγula'),
			into: proposal('aγula', { cyrillic: ['уул', 'агуул'] }),
			reason: 'r',
			version: 1
		};
		expect(await fails(splitEntry(db, as(ED), id, input))).toEqual({
			code: 'invalid',
			problems: ['уул is in both parts']
		});
		expect(
			(
				await fails(
					splitEntry(db, as(ED), id, {
						...input,
						into: proposal('aγula', { roman: 'ger', cyrillic: ['агуул'] })
					})
				)
			).problems
		).toEqual(['into: roman does not spell bichig']);
		expect((await fails(splitEntry(db, as(REV), id, input))).code).toBe('forbidden');
		const one = await seed(db, word('dalai'));
		expect((await fails(splitEntry(db, as(ED), one, { ...input, version: 1 }))).code).toBe('state');
		const gone = await twoWords({ status: 'rejected', reviews: [review()] });
		expect((await fails(splitEntry(db, as(ED), gone, input))).code).toBe('state');
	});
});

describe('direct actions on an entry another editor has confirmed', () => {
	it('wait for a second editor as a pending suggestion by the editor', async () => {
		const id = await confirmed();
		const out = await editEntry(
			db,
			as(ED),
			id,
			{
				proposal: proposal('aγula', { pos: ['noun'] }),
				confirm: true,
				reason: 'a noun',
				version: 1
			},
			DAY
		);
		expect(out).toEqual({ state: 'pending', suggestionId: 1 });
		expect((await getEntry(db, id))?.version).toBe(1);
		const view = await getSuggestion(db, null, 1);
		expect(view.suggestion).toMatchObject({
			kind: 'edit',
			actor: ED,
			state: 'pending',
			decidedBy: ED,
			decision: 'a noun',
			verdict: 'checked',
			baseVersion: 1
		});
		expect(view.diff.find((d) => d.field === 'pos')).toMatchObject({ change: 'added' });
		expect(view.was).toBe('checked');
		expect(view.events.map((e) => [e.type, e.data])).toEqual([
			[
				'suggestion.open',
				{ kind: 'edit', proposal: proposal('aγula', { pos: ['noun'] }), version: 1 }
			],
			['suggestion.accept', { pending: true, version: 1 }]
		]);

		expect((await fails(rejectEntry(db, as(ED), id, { reason: 'and', version: 1 }))).code).toBe(
			'duplicate'
		);
		expect((await fails(agree(db, as(ED), 1))).code).toBe('same-editor');
		await agree(db, as(EVE), 1, {}, DAY);
		expect((await getEntry(db, id))?.word).toMatchObject({
			pos: ['noun'],
			status: 'verified',
			reviews: [review(), review(ED, '2026-12-01'), review(EVE, '2026-12-01')]
		});
		const [, edit] = (await eventsBySuggestion(db, 1)).items;
		expect(edit).toMatchObject({ type: 'word.edit', actor: EVE, reason: 'a noun' });
		await chainOk(db);
	});

	it('are applied at once by the owner', async () => {
		const id = await confirmed();
		const out = await rejectEntry(db, as(OWNER), id, { reason: 'not a word', version: 1 });
		expect(out.state).toBe('applied');
		expect((await getEntry(db, id))?.word.status).toBe('rejected');
	});

	it('add no word of the second editor’s to a change the first does not vouch for', async () => {
		const id = await confirmed();
		const out = await editEntry(db, as(ED), id, {
			proposal: proposal('aγula', { cyrillic: ['агуул'] }),
			confirm: false,
			reason: 'r',
			version: 1
		});
		if (out.state !== 'pending') throw new Error(out.state);
		await agree(db, as(EVE), out.suggestionId);
		const made = (await getEntry(db, id))!.word;
		expect([made.cyrillic, made.status, made.reviews]).toEqual([['агуул'], 'unchecked', undefined]);
	});

	it('reject an entry with its replacement after a second editor, by both', async () => {
		const id = await confirmed();
		const other = await seed(db, word('aγula', { kind: 'form' }));
		const out = await rejectEntry(db, as(ED), id, { replacedBy: other, reason: 'dup', version: 1 });
		expect(out.state).toBe('pending');
		if (out.state !== 'pending') return;
		await agree(db, as(EVE), out.suggestionId);
		expect((await getEntry(db, id))?.word).toMatchObject({
			status: 'rejected',
			replacedBy: other,
			reviews: [{ by: ED }, { by: EVE }]
		});
	});

	it('split an entry after a second editor', async () => {
		const id = await twoWords({ status: 'checked', reviews: [review()] });
		const out = await splitEntry(db, as(ED), id, {
			keep: proposal('aγula'),
			into: proposal('aγula', { cyrillic: ['агуул'] }),
			reason: 'two words',
			version: 1
		});
		expect(out.state).toBe('pending');
		if (out.state !== 'pending') return;
		const view = await getSuggestion(db, null, out.suggestionId);
		expect(view.suggestion.kind).toBe('split');
		expect(view.split?.keep.find((d) => d.field === 'cyrillic')).toMatchObject({
			removed: ['агуул']
		});
		expect(view.split?.into.every((d) => d.change === 'added')).toBe(true);
		expect(view.diff).toEqual([]);
		const done = await agree(db, as(EVE), out.suggestionId);
		expect(done.wordId).toBe(id);
		expect((await getEntry(db, id + 1))?.word).toMatchObject({
			cyrillic: ['агуул'],
			status: 'checked',
			reviews: [{ by: ED }, { by: EVE }]
		});
		expect((await history(db, id + 1))[0]).toMatchObject({
			suggestionId: out.suggestionId,
			data: { from: id }
		});
		await chainOk(db);
	});

	it('can be withdrawn by the editor who filed them, or rejected by another', async () => {
		const id = await confirmed();
		const input = {
			proposal: proposal('aγula', { pos: ['noun'] }),
			confirm: true,
			reason: 'r',
			version: 1
		};
		const a = await editEntry(db, as(ED), id, input);
		if (a.state !== 'pending') throw new Error('not pending');
		expect((await withdrawSuggestion(db, as(ED), a.suggestionId)).state).toBe('withdrawn');
		const b = await editEntry(db, as(ED), id, input);
		if (b.state !== 'pending') throw new Error('not pending');
		const out = await reject(db, as(EVE), b.suggestionId, { code: 'incorrect' });
		expect(out.state).toBe('rejected');
		expect((await getEntry(db, id))?.version).toBe(1);
	});

	it('leave other people’s suggestions to go stale', async () => {
		const id = await seed(db, word('aγula'));
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['агуул'] })
		});
		await editEntry(db, as(ED), id, {
			proposal: proposal('aγula', { pos: ['noun'] }),
			confirm: true,
			reason: 'r',
			version: 1
		});
		expect((await getSuggestion(db, null, s.id)).stale).toBe(true);
	});
});
