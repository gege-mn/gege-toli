import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeEntry, getEntry, history } from '../entries.ts';
import { eventsBySuggestion } from '../events.ts';
import { freshDb } from '../test/db.ts';
import { accept, agree, markProposed, reject } from './decisions.ts';
import { getSuggestion, openSuggestion, withdrawSuggestion } from './suggestions.ts';
import {
	as,
	at,
	CARA,
	CARL,
	chainOk,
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
const edit = async (wordId: number, over = { cyrillic: ['агуул'] }) =>
	openSuggestion(db, as(CARA), { wordId, proposal: proposal('aγula', over) });

describe('markProposed', () => {
	it('lets a reviewer endorse an open suggestion that is not their own', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		expect((await fails(markProposed(db, as(CARL), s.id))).code).toBe('forbidden');
		const done = await markProposed(db, as(REV), s.id, { words: 'looks right' });
		expect(done.state).toBe('proposed');
		const [e] = (await eventsBySuggestion(db, s.id)).items;
		expect(e).toMatchObject({ type: 'suggestion.propose', actor: REV, reason: 'looks right' });
		expect(await fails(markProposed(db, as(ED), s.id))).toEqual({
			code: 'state',
			problems: [`suggestion ${s.id} is proposed`]
		});
		const own = await openSuggestion(db, as(REV), { proposal: proposal('dalai') });
		expect((await fails(markProposed(db, as(REV), own.id))).code).toBe('forbidden');
		await chainOk(db);
	});
});

describe('accept', () => {
	it('creates a new entry, confirmed by the editor, in one batch with the acceptance', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		const out = await accept(db, as(ED), s.id, { words: 'attested' }, DAY);
		expect(out.state).toBe('accepted');
		if (out.state !== 'accepted') return;
		expect(out.suggestion).toMatchObject({
			state: 'accepted',
			wordId: out.wordId,
			decidedBy: ED,
			decision: 'attested',
			verdict: 'checked',
			secondBy: null
		});
		const entry = await getEntry(db, out.wordId);
		expect(entry?.word).toEqual({
			id: out.wordId,
			...proposal('aγula'),
			status: 'checked',
			reviews: [review(ED, '2026-12-01')]
		});
		const events = (await eventsBySuggestion(db, s.id)).items.reverse();
		expect(events.map((e) => [e.type, e.actor, e.wordId])).toEqual([
			['suggestion.open', CARA, null],
			['word.create', ED, out.wordId],
			['suggestion.accept', ED, out.wordId]
		]);
		expect(events[1].reason).toBe('attested');
		expect(events[2].data).toEqual({});
		await chainOk(db);
	});

	it('dates the review by the day it is in Ulaanbaatar, its events still to the millisecond', async () => {
		// Midnight there is 16:00 in UTC.
		for (const [roman, at, day] of [
			['aγula', '2026-12-01T15:59:59.999Z', '2026-12-01'],
			['naγur', '2026-12-01T16:00:00.000Z', '2026-12-02'],
			['modu', '2026-12-31T23:10:00.000Z', '2027-01-01']
		] as const) {
			const then = { now: () => at };
			const s = await openSuggestion(db, as(CARA), { proposal: proposal(roman) }, then);
			const out = await accept(db, as(ED), s.id, {}, then);
			if (out.state !== 'accepted') throw new Error(out.state);
			expect((await getEntry(db, out.wordId))?.word.reviews).toEqual([review(ED, day)]);
			const events = (await eventsBySuggestion(db, s.id)).items;
			expect(events.find((e) => e.type === 'word.create')?.at).toBe(at);
		}
		await chainOk(db);
	});

	it('applies an edit of an entry nobody else has confirmed, marked proposed or not', async () => {
		const id = await seed(db, word('aγula'));
		const s = await edit(id);
		await markProposed(db, as(REV), s.id);
		const out = await accept(db, as(EVE), s.id);
		expect(out.state).toBe('accepted');
		expect((await getEntry(db, id))?.word).toMatchObject({
			cyrillic: ['агуул'],
			status: 'checked',
			reviews: [{ by: EVE }]
		});
		expect((await history(db, id)).map((e) => e.type)).toEqual([
			'suggestion.accept',
			'word.edit',
			'suggestion.propose',
			'suggestion.open',
			'word.create'
		]);
		expect((await history(db, id))[1]).toMatchObject({
			type: 'word.edit',
			suggestionId: s.id,
			data: { version: 2 }
		});
	});

	it('refuses anyone below editor, without a fresh passkey or not ready, and bad input', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		expect((await fails(accept(db, as(REV), s.id))).code).toBe('forbidden');
		expect((await fails(accept(db, as(CARL), s.id))).code).toBe('forbidden');
		expect((await fails(accept(db, as(ED, { passkeyFresh: false }), s.id))).code).toBe('forbidden');
		expect((await fails(accept(db, as(ED, { ready: false }), s.id))).code).toBe('forbidden');
		// A session from before a demotion carries a role the person no longer has.
		await db.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").bind(EVE).run();
		expect((await fails(accept(db, as(EVE), s.id))).code).toBe('forbidden');
		const words = 'ж'.repeat(1001);
		expect((await fails(accept(db, as(ED), s.id, { words }))).code).toBe('too-large');
		expect((await fails(accept(db, as(ED), 99))).code).toBe('not-found');
		expect((await getSuggestion(db, null, s.id)).suggestion.state).toBe('open');
	});

	it('refuses a decided suggestion', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		await withdrawSuggestion(db, as(CARA), s.id);
		expect(await fails(accept(db, as(ED), s.id))).toEqual({
			code: 'state',
			problems: [`suggestion ${s.id} is withdrawn`]
		});
	});

	it('refuses when the entry moved since, until the editor compares the current version', async () => {
		const id = await seed(db, word('aγula'));
		const s = await edit(id);
		await changeEntry(db, {
			type: 'word.edit',
			actor: OWNER,
			id,
			doc: word('aγula', { pos: ['noun'] })
		});
		expect(await fails(accept(db, as(ED), s.id))).toEqual({
			code: 'stale',
			problems: [`entry ${id} is at version 2, and this was compared with version 1`]
		});
		expect((await fails(accept(db, as(ED), s.id, { version: 1 }))).code).toBe('stale');
		const out = await accept(db, as(ED), s.id, { version: 2 });
		expect(out.state).toBe('accepted');
		// The proposal replaces the words: pos was not in it.
		expect((await getEntry(db, id))?.word.pos).toBeUndefined();
	});

	it('applies a suggestion to an entry that moved without undoing what it does not show', async () => {
		const person = { cyrillic: ['Дорж'], names: ['person' as const], bearers: 93 };
		const id = await seed(db, word('dorji', { ...person, origin: ['bo'] }));
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('dorji', { ...person, cyrillic: ['Дорж', 'Доржи'] })
		});
		const doc = word('dorji', { ...person, origin: ['bo', 'sa'], bearers: 94 });
		await changeEntry(db, { type: 'word.edit', actor: OWNER, id, doc });
		await accept(db, as(ED), s.id, { version: 2 }, DAY);
		expect((await getEntry(db, id))?.word).toEqual({
			id,
			...doc,
			cyrillic: ['Дорж', 'Доржи'],
			status: 'checked',
			reviews: [review(ED, '2026-12-01')]
		});
	});

	it('refuses a proposal that the entries since make invalid', async () => {
		const s = await openSuggestion(db, as(CARA), {
			proposal: proposal('aγula', {
				misspellings: [{ roman: 'ger', bichig: proposal('ger').bichig }]
			})
		});
		await seed(db, word('ger'));
		const out = await fails(accept(db, as(ED), s.id));
		expect(out).toEqual({ code: 'invalid', problems: ['misspelling ger is entry 1'] });
		expect((await getSuggestion(db, null, s.id)).suggestion.state).toBe('open');
	});
});

describe('a change to an entry that another editor has confirmed', () => {
	const confirmed = () => seed(db, word('aγula', { status: 'checked', reviews: [review()] }));

	it('waits for a second editor, and is then confirmed by both', async () => {
		const id = await confirmed();
		const s = await edit(id);
		const first = await accept(db, as(ED), s.id, { words: 'yes' }, DAY);
		expect(first.state).toBe('pending');
		expect(first.suggestion).toMatchObject({
			state: 'pending',
			decidedBy: ED,
			verdict: 'checked',
			baseVersion: 1
		});
		expect((await getEntry(db, id))?.version).toBe(1);
		const [pending] = (await eventsBySuggestion(db, s.id)).items;
		expect(pending).toMatchObject({ type: 'suggestion.accept', actor: ED, reason: 'yes' });
		expect(pending.data).toEqual({ pending: true, version: 1 });

		expect(await fails(accept(db, as(ED), s.id))).toEqual({
			code: 'state',
			problems: [`suggestion ${s.id} is waiting for a second editor`]
		});
		expect((await fails(agree(db, as(ED), s.id))).code).toBe('same-editor');
		expect((await fails(agree(db, as(REV), s.id))).code).toBe('forbidden');
		expect((await fails(agree(db, as(EVE, { passkeyFresh: false }), s.id))).code).toBe('forbidden');
		expect((await fails(reject(db, as(REV), s.id, { code: 'spam' }))).code).toBe('forbidden');
		// Its author cannot pull it back once an editor has accepted it.
		expect((await fails(withdrawSuggestion(db, as(CARA), s.id))).code).toBe('state');

		const done = await agree(db, as(EVE), s.id, { words: 'agreed' }, DAY);
		expect(done.suggestion).toMatchObject({ state: 'accepted', decidedBy: ED, secondBy: EVE });
		// The owner had confirmed it as it was written before.
		expect((await getEntry(db, id))?.word).toMatchObject({
			cyrillic: ['агуул'],
			status: 'checked',
			reviews: [review(ED, '2026-12-01'), review(EVE, '2026-12-01')]
		});
		const events = (await eventsBySuggestion(db, s.id)).items;
		expect(events.slice(0, 2).map((e) => [e.type, e.actor])).toEqual([
			['suggestion.accept', EVE],
			['word.edit', EVE]
		]);
		expect(events[0].data).toEqual({ second: true });
		expect(events[1].data).toMatchObject({ version: 2 });
		expect(events[1].reason).toBe('yes');
		expect((await fails(agree(db, as(OWNER), s.id))).code).toBe('state');
		await chainOk(db);
	});

	it('keeps every earlier confirmation where the word is written as it was', async () => {
		const id = await confirmed();
		const s = await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { pos: ['noun'] })
		});
		await accept(db, as(ED), s.id, {}, DAY);
		await agree(db, as(EVE), s.id, {}, DAY);
		expect((await getEntry(db, id))?.word).toMatchObject({
			pos: ['noun'],
			status: 'verified',
			reviews: [review(), review(ED, '2026-12-01'), review(EVE, '2026-12-01')]
		});
	});

	it('is applied at once when the owner accepts it', async () => {
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [review(ED)] }));
		const s = await edit(id);
		const out = await accept(db, as(OWNER), s.id);
		expect(out.state).toBe('accepted');
		expect((await getEntry(db, id))?.word).toMatchObject({
			cyrillic: ['агуул'],
			reviews: [{ by: OWNER }]
		});
	});

	it('is applied at once when nobody but the editor accepting it has confirmed the entry', async () => {
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [review(ED)] }));
		const s = await edit(id);
		expect((await accept(db, as(ED), s.id)).state).toBe('accepted');
	});

	it('takes the owner as a second editor', async () => {
		const id = await confirmed();
		const s = await edit(id);
		await accept(db, as(EVE), s.id);
		const out = await agree(db, as(OWNER), s.id);
		expect(out.suggestion.secondBy).toBe(OWNER);
		expect((await getEntry(db, id))?.word).toMatchObject({
			status: 'checked',
			reviews: [{ by: EVE }, { by: OWNER }]
		});
	});

	it('refuses the second editor when the entry moved after the first accepted', async () => {
		const id = await confirmed();
		const s = await edit(id);
		await accept(db, as(ED), s.id);
		await changeEntry(db, {
			type: 'word.edit',
			actor: OWNER,
			id,
			doc: word('aγula', { status: 'checked', reviews: [review()], pos: ['noun'] })
		});
		expect((await fails(agree(db, as(EVE), s.id))).code).toBe('stale');
		expect((await getSuggestion(db, null, s.id)).suggestion.state).toBe('pending');
		const out = await reject(db, as(EVE), s.id, { code: 'other', words: 'the entry moved' });
		expect(out).toMatchObject({ state: 'rejected', decidedBy: EVE, reasonCode: 'other' });
	});

	it('refuses the second when the first is no longer an editor', async () => {
		const id = await confirmed();
		const s = await edit(id);
		await accept(db, as(ED), s.id);
		await db.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").bind(ED).run();
		expect(await fails(agree(db, as(EVE), s.id))).toEqual({
			code: 'state',
			problems: [`contributor ${ED}, who accepted it, is no longer an editor: reject it`]
		});
	});

	it('refuses the second when the first was blocked or deleted their account', async () => {
		const id = await confirmed();
		const s = await edit(id);
		await accept(db, as(ED), s.id);
		await db.prepare('UPDATE users SET email = NULL WHERE id = ?').bind(ED).run();
		expect((await fails(agree(db, as(EVE), s.id))).code).toBe('state');
		await db
			.prepare(
				"UPDATE users SET email = 'back@example.test', blocked_at = '2026-11-02' WHERE id = ?"
			)
			.bind(ED)
			.run();
		expect((await fails(agree(db, as(EVE), s.id))).code).toBe('state');
		expect((await getSuggestion(db, null, s.id)).suggestion.state).toBe('pending');
	});

	it('refuses the suggestion’s author as the second editor', async () => {
		const id = await confirmed();
		const s = await openSuggestion(db, as(EVE), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['агуул'] })
		});
		await accept(db, as(ED), s.id);
		expect((await fails(agree(db, as(EVE), s.id))).code).toBe('same-editor');
		expect((await agree(db, as(OWNER), s.id)).suggestion.secondBy).toBe(OWNER);
	});
});

describe('reject', () => {
	it('takes any reason from an editor, words for "other", and records the decision', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') }, DAY);
		expect(await fails(reject(db, as(ED), s.id, { code: 'other' }))).toEqual({
			code: 'invalid',
			problems: ['the reason "other" needs words']
		});
		expect((await fails(reject(db, as(ED), s.id, { code: 'nonsense' }))).code).toBe('invalid');
		const out = await reject(db, as(ED), s.id, { code: 'no-evidence', words: 'where?' }, DAY);
		expect(out).toMatchObject({
			state: 'rejected',
			reasonCode: 'no-evidence',
			decision: 'where?',
			decidedBy: ED,
			decidedAt: '2026-12-01T10:00:00.000Z'
		});
		const [e] = (await eventsBySuggestion(db, s.id)).items;
		expect(e).toMatchObject({
			type: 'suggestion.reject',
			data: { code: 'no-evidence' },
			reason: 'where?'
		});
		expect((await fails(reject(db, as(EVE), s.id, { code: 'spam' }))).code).toBe('state');
		await chainOk(db);
	});

	it('lets a reviewer reject only as spam or duplicate', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		expect(await fails(reject(db, as(REV), s.id, { code: 'incorrect' }))).toEqual({
			code: 'forbidden',
			problems: ['a reviewer may not reject as incorrect']
		});
		expect((await fails(reject(db, as(CARL), s.id, { code: 'spam' }))).code).toBe('forbidden');
		expect((await reject(db, as(REV), s.id, { code: 'duplicate' })).state).toBe('rejected');
	});

	it('refuses one’s own suggestion: withdraw it instead', async () => {
		const s = await openSuggestion(db, as(ED), { proposal: proposal('aγula') });
		expect(await fails(reject(db, as(ED), s.id, { code: 'spam' }))).toEqual({
			code: 'forbidden',
			problems: ['withdraw your own suggestion instead']
		});
	});

	it('refuses words over the limit', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		const out = await fails(reject(db, as(ED), s.id, { code: 'other', words: 'ж'.repeat(1001) }));
		expect(out).toEqual({ code: 'too-large', problems: ['words is over 1000 characters'] });
	});
});

describe('races', () => {
	it('lets one of two editors accepting at once win, and the other see it decided', async () => {
		const id = await seed(db, word('aγula'));
		const s = await edit(id);
		const results = await Promise.allSettled([accept(db, as(ED), s.id), accept(db, as(EVE), s.id)]);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		const lost = results.find((r) => r.status === 'rejected');
		expect((lost?.reason as { code: string }).code).toBe('state');
		expect((await getEntry(db, id))?.version).toBe(2);
		await chainOk(db);
	});

	it('lets one of two second editors agreeing at once apply it', async () => {
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [review()] }));
		const s = await edit(id);
		await accept(db, as(ED), s.id);
		const results = await Promise.allSettled([
			agree(db, as(EVE), s.id),
			agree(db, as(OWNER), s.id)
		]);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		expect((await getEntry(db, id))?.version).toBe(2);
		await chainOk(db);
	});

	it('keeps one suggestion when the same person opens two at once', async () => {
		const id = await seed(db, word('aγula'));
		const results = await Promise.allSettled([edit(id), edit(id, { cyrillic: ['уулс'] })]);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		const lost = results.find((r) => r.status === 'rejected');
		expect((lost?.reason as { code: string }).code).toBe('duplicate');
	});
});

describe('the chain', () => {
	it('holds across a whole run of decisions', async () => {
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [review()] }));
		const a = await edit(id);
		const b = await openSuggestion(
			db,
			as(CARL),
			{ proposal: proposal('dalai') },
			at('2026-12-02T00:00:00.000Z')
		);
		await markProposed(db, as(REV), b.id);
		await accept(db, as(ED), a.id);
		await accept(db, as(EVE), b.id);
		await agree(db, as(EVE), a.id);
		expect(await chainOk(db)).toBe(9);
	});
});
