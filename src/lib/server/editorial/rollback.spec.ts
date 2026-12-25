import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Word } from '../../words.ts';
import { changeEntry, getEntry, history } from '../entries.ts';
import { getEvent } from '../events.ts';
import { freshDb } from '../test/db.ts';
import { accept, agree } from './decisions.ts';
import { addComment, hideComment } from './discussion.ts';
import { editEntry, rejectEntry, splitEntry } from './direct.ts';
import { block, openRequests } from './people.ts';
import { planDigest, planRollback, rollback } from './rollback.ts';
import { loadSuggestion, openSuggestion } from './suggestions.ts';
import {
	as,
	at,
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

const t = (n: number) => at(`2030-01-01T${String(n).padStart(2, '0')}:00:00.000Z`);
const WINDOW = { from: '2030-01-01T00:00:00.000Z', to: '2030-01-02T00:00:00.000Z' };
const LATER = at('2030-01-05T00:00:00.000Z');
const docOf = async (id: number) => (await getEntry(db, id))!.word;

/**
 * EVE, in the window: edits e1 twice, edits e2 (which ED edits after her), splits e3 into e5,
 * accepts CARA's new entry e6, files a change to e4, which the owner confirmed, and opens a
 * suggestion.
 */
async function scene() {
	const e1 = await seed(db, word('aγula'));
	const e2 = await seed(db, word('dalai'));
	const e3 = await seed(db, word('ger', { cyrillic: ['гэр', 'гэрийн'] }));
	const e4 = await seed(db, word('kele', { status: 'checked', reviews: [review()] }));
	const before = new Map<number, Word>();
	for (const id of [e1, e2, e3, e4]) before.set(id, await docOf(id));
	const asked = await openSuggestion(
		db,
		as(CARA),
		{ proposal: proposal('baγatur') },
		at('2029-12-31T00:00:00.000Z')
	);

	const reason = 'r';
	await editEntry(
		db,
		as(EVE),
		e1,
		{ proposal: proposal('aγula', { pos: ['noun'] }), confirm: true, reason, version: 1 },
		t(1)
	);
	await editEntry(
		db,
		as(EVE),
		e2,
		{ proposal: proposal('dalai', { kind: 'form' }), confirm: false, reason, version: 1 },
		t(2)
	);
	const split = await splitEntry(
		db,
		as(EVE),
		e3,
		{
			keep: proposal('ger', { cyrillic: ['гэр'] }),
			into: proposal('ger', { cyrillic: ['гэрийн'] }),
			reason,
			version: 1
		},
		t(3)
	);
	const e5 = split.state === 'applied' ? split.into! : 0;
	const accepted = await accept(db, as(EVE), asked.id, {}, t(4));
	const e6 = accepted.state === 'accepted' ? accepted.wordId : 0;
	await editEntry(
		db,
		as(EVE),
		e1,
		{
			proposal: proposal('aγula', { pos: ['noun'], cyrillic: ['агуул'] }),
			confirm: true,
			reason,
			version: 2
		},
		t(5)
	);
	await editEntry(
		db,
		as(ED),
		e2,
		{ proposal: proposal('dalai', { pos: ['noun'] }), confirm: true, reason, version: 2 },
		t(6)
	);
	const pending = await editEntry(
		db,
		as(EVE),
		e4,
		{ proposal: proposal('kele', { pos: ['noun'] }), confirm: true, reason, version: 1 },
		t(7)
	);
	const own = await openSuggestion(db, as(EVE), { proposal: proposal('čaγ') }, t(8));
	return {
		e1,
		e2,
		e3,
		e4,
		e5,
		e6,
		before,
		asked: asked.id,
		pending: pending.state === 'pending' ? pending.suggestionId : 0,
		own: own.id
	};
}

const input = { of: EVE, ...WINDOW, reason: 'vandalism' };

describe('rollback', () => {
	it('restores what she changed, skips what others changed after, and rejects her suggestions', async () => {
		const s = await scene();
		const dry = await planRollback(db, as(ED), input, LATER);
		const eventsBefore = await count(db, 'events');
		expect(dry.problems).toEqual([]);
		expect(dry.restore.map((r) => [r.wordId, r.created])).toEqual([
			[s.e1, false],
			[s.e3, false],
			[s.e5, true],
			[s.e6, true]
		]);
		expect(dry.restore[0].events).toHaveLength(2);
		expect(dry.restore[0].doc).toEqual(s.before.get(s.e1));
		expect(dry.restore[1].doc).toEqual(s.before.get(s.e3));
		expect(dry.restore[2].doc).toMatchObject({
			status: 'rejected',
			replacedBy: s.e3,
			reviews: [{ by: ED }]
		});
		expect(dry.restore[3].doc).toMatchObject({ status: 'rejected', reviews: [{ by: ED }] });
		expect(dry.restore[3].doc.replacedBy).toBeUndefined();
		expect(dry.skipped).toMatchObject([
			{ wordId: s.e2, why: 'changed-later', events: [expect.any(Number)] }
		]);
		expect(dry.suggestions).toEqual([s.pending, s.own]);
		expect(dry.comments).toEqual([]);
		expect(dry.requests).toEqual([]);
		expect(await count(db, 'events')).toBe(eventsBefore);

		const done = await rollback(db, as(ED), input, LATER);
		expect(done.plan).toEqual(dry);

		expect(await docOf(s.e1)).toEqual(s.before.get(s.e1));
		expect(await docOf(s.e3)).toEqual(s.before.get(s.e3));
		expect(await docOf(s.e5)).toMatchObject({ status: 'rejected', replacedBy: s.e3 });
		expect(await docOf(s.e6)).toMatchObject({ status: 'rejected' });
		expect(await docOf(s.e2)).toMatchObject({ pos: ['noun'] });
		expect(await docOf(s.e4)).toEqual(s.before.get(s.e4));
		for (const id of [s.pending, s.own]) {
			expect(await loadSuggestion(db, id)).toMatchObject({
				state: 'rejected',
				reasonCode: 'other',
				decision: 'vandalism',
				decidedBy: ED
			});
		}
		expect((await loadSuggestion(db, s.asked)).state).toBe('accepted');

		expect(done.event).toMatchObject({
			type: 'rollback',
			actor: ED,
			subject: EVE,
			reason: 'vandalism'
		});
		expect(done.event.data).toEqual({
			of: EVE,
			...WINDOW,
			events: dry.restore.flatMap((r) => r.events).sort((a, b) => a - b),
			skipped: dry.skipped[0].events
		});
		expect(
			done.events.map((e) => [e.type, e.type === 'suggestion.reject' ? e.suggestionId : e.wordId])
		).toEqual([
			['rollback', null],
			['word.edit', s.e1],
			['word.edit', s.e3],
			['word.edit', s.e5],
			['word.edit', s.e6],
			['suggestion.reject', s.pending],
			['suggestion.reject', s.own]
		]);
		expect(done.events.every((e) => e.id > eventsBefore)).toBe(true);
		// History keeps everything she did.
		expect((await history(db, s.e1)).filter((e) => e.actor === EVE)).toHaveLength(2);
		await chainOk(db);
	});

	it('skips, the second time, every entry the first rollback restored', async () => {
		const s = await scene();
		await rollback(db, as(ED), input, LATER);
		const again = await planRollback(db, as(ED), input, LATER);
		expect(again.restore).toEqual([]);
		expect(again.suggestions).toEqual([]);
		expect(again.skipped.map((k) => [k.wordId, k.why])).toEqual([
			[s.e1, 'changed-later'],
			[s.e2, 'changed-later'],
			[s.e3, 'changed-later'],
			[s.e5, 'changed-later'],
			[s.e6, 'changed-later']
		]);
		expect(await fails(rollback(db, as(ED), input, LATER))).toEqual({
			code: 'unchanged',
			problems: ['nothing to roll back']
		});
	});

	it('leaves what another editor confirmed to them, to the owner, or to two editors', async () => {
		const e = await seed(db, word('kele', { status: 'checked', reviews: [review()] }));
		const was = await docOf(e);
		const filed = await editEntry(
			db,
			as(EVE),
			e,
			{ proposal: proposal('kele', { pos: ['noun'] }), confirm: true, reason: 'r', version: 1 },
			t(1)
		);
		if (filed.state !== 'pending') throw new Error('not pending');
		await agree(db, as(ED), filed.suggestionId, {}, t(2));
		expect(await docOf(e)).toMatchObject({ pos: ['noun'], status: 'verified' });

		await db.prepare("UPDATE users SET role = 'editor' WHERE id = ?").bind(REV).run();
		const byThird = await planRollback(db, as(REV, { role: 'editor' }), input, LATER);
		expect(byThird.skipped).toMatchObject([{ wordId: e, why: 'confirmed', later: [] }]);
		expect(byThird.restore).toEqual([]);
		expect((await planRollback(db, as(ED), input, LATER)).restore).toHaveLength(1);
		const byOwner = await rollback(db, as(OWNER), input, LATER);
		expect(byOwner.plan.restore.map((r) => r.wordId)).toEqual([e]);
		expect(await docOf(e)).toEqual(was);
		await chainOk(db);
	});

	it('takes back a contributor’s accepted suggestions and rejects their open ones', async () => {
		const e = await seed(db, word('aγula'));
		const s = await openSuggestion(
			db,
			as(CARA),
			{ wordId: e, proposal: proposal('aγula', { pos: ['verb'] }) },
			t(1)
		);
		await accept(db, as(ED), s.id, {}, t(2));
		const other = await openSuggestion(db, as(CARA), { proposal: proposal('dalai') }, t(3));
		const by = { ...input, of: CARA, reason: 'bad' };
		expect((await planRollback(db, as(EVE), by, LATER)).skipped).toMatchObject([
			{ wordId: e, why: 'confirmed' }
		]);
		const out = await rollback(db, as(ED), by, LATER);
		expect(out.plan.restore.map((r) => r.wordId)).toEqual([e]);
		expect(out.plan.suggestions).toEqual([other.id]);
		expect((await docOf(e)).pos).toBeUndefined();
		await chainOk(db);
	});

	it('rejects another spelling she made, which is then of no word', async () => {
		const lead = await seed(db, word('aγula'));
		const doc = word('aqula', { variantOf: lead });
		const { id } = await changeEntry(db, { type: 'word.create', actor: EVE, doc }, t(1));
		await rollback(db, as(ED), input, LATER);
		const { variantOf, ...made } = await docOf(id);
		expect(made).toMatchObject({ status: 'rejected', roman: 'aqula' });
		expect(variantOf).toBeUndefined();
	});

	it('skips an entry she changed again after the window', async () => {
		const e = await seed(db, word('aγula'));
		await editEntry(
			db,
			as(EVE),
			e,
			{ proposal: proposal('aγula', { pos: ['noun'] }), confirm: true, reason: 'r', version: 1 },
			t(1)
		);
		await editEntry(
			db,
			as(EVE),
			e,
			{ proposal: proposal('aγula', { pos: ['verb'] }), confirm: true, reason: 'r', version: 2 },
			at('2030-01-03T00:00:00.000Z')
		);
		const plan = await planRollback(db, as(ED), input, LATER);
		const last = (await history(db, e))[0].id;
		expect(plan.skipped).toEqual([
			{ wordId: e, events: [last - 1], why: 'changed-later', later: [last] }
		]);
	});

	it('finds nothing to write where her changes cancel out', async () => {
		const e = await seed(db, word('aγula'));
		await editEntry(
			db,
			as(EVE),
			e,
			{
				proposal: proposal('aγula', { pos: ['noun'] }),
				confirm: false,
				reason: 'r',
				version: 1
			},
			t(1)
		);
		await editEntry(
			db,
			as(EVE),
			e,
			{ proposal: proposal('aγula'), confirm: false, reason: 'r', version: 2 },
			t(2)
		);
		const plan = await planRollback(db, as(ED), input, LATER);
		expect(plan.restore).toEqual([]);
		expect(plan.unchanged).toEqual([{ wordId: e, events: [2, 3] }]);
		expect((await fails(rollback(db, as(ED), input, LATER))).code).toBe('unchanged');
	});

	it('reports what the rules across entries refuse, and then refuses it', async () => {
		const a = await seed(db, word('ger'));
		await rejectEntry(db, as(EVE), a, { reason: 'r', version: 1 }, t(1));
		await changeEntry(db, {
			type: 'word.create',
			actor: ED,
			doc: word('kele', { misspellings: [{ roman: 'ger', bichig: proposal('ger').bichig }] })
		});
		const plan = await planRollback(db, as(ED), input, LATER);
		expect(plan.problems).toEqual(['entry 2 lists this spelling as a misspelling']);
		expect(await fails(rollback(db, as(ED), input, LATER))).toEqual({
			code: 'invalid',
			problems: plan.problems
		});
		expect((await docOf(a)).status).toBe('rejected');
	});

	it('runs only the plan that was shown, refusing one that moved even while it ran', async () => {
		const e = await seed(db, word('aγula'));
		const other = await seed(db, word('dalai'));
		const edit = (id: number, by: number, roman: string, iso: string) =>
			editEntry(
				db,
				as(by),
				id,
				{ proposal: proposal(roman, { pos: ['noun'] }), confirm: true, reason: 'r', version: 1 },
				at(iso)
			);
		await edit(e, EVE, 'aγula', '2030-01-01T01:00:00.000Z');
		const shown = await planDigest(await planRollback(db, as(ED), input, LATER));

		// Another of her changes in the window lands after the dry run, as the rollback starts:
		// the first try loses the race, the second computes a plan with it, which is not the one
		// shown.
		let raced = false;
		const racing = {
			prepare: (query: string) => db.prepare(query),
			batch: async (statements: D1PreparedStatement[]) => {
				if (!raced) {
					raced = true;
					await edit(other, EVE, 'dalai', '2030-01-01T02:00:00.000Z');
				}
				return db.batch(statements);
			}
		} as unknown as D1Database;
		const eventsBefore = await count(db, 'events');
		expect(await fails(rollback(racing, as(ED), { ...input, expect: shown }, LATER))).toEqual({
			code: 'stale',
			problems: ['the plan is not the one shown']
		});
		expect(raced).toBe(true);
		expect(await count(db, 'events')).toBe(eventsBefore + 1);
		expect((await docOf(e)).pos).toEqual(['noun']);

		const now = await planRollback(db, as(ED), input, LATER);
		expect(now.restore.map((r) => r.wordId)).toEqual([e, other]);
		const done = await rollback(db, as(ED), { ...input, expect: await planDigest(now) }, LATER);
		expect(done.plan).toEqual(now);
		await chainOk(db);
	});

	it('hides her comments and cancels what waits on her as a first editor, all in its batch', async () => {
		const confirmed = await seed(db, word('kele', { status: 'checked', reviews: [review()] }));
		const theirs = await openSuggestion(
			db,
			as(CARA),
			{ wordId: confirmed, proposal: proposal('kele', { pos: ['noun'] }) },
			at('2029-12-31T00:00:00.000Z')
		);
		const waiting = await accept(db, as(EVE), theirs.id, {}, t(1));
		expect(waiting.state).toBe('pending');
		const said = await addComment(db, as(EVE), theirs.id, 'spam', t(2));
		const shownAlready = await addComment(db, as(EVE), theirs.id, 'more', t(3));
		await hideComment(db, as(REV), shownAlready.id, { hidden: true, reason: 'noise' }, t(4));
		const before = await addComment(db, as(EVE), theirs.id, 'fine', at('2029-12-31T12:00:00.000Z'));
		const others = await addComment(db, as(CARA), theirs.id, 'mine', t(5));
		await block(db, as(EVE), ED, { reason: 'r' }, t(6));
		const [request] = await openRequests(db);
		expect(request).toMatchObject({ firstBy: EVE, subject: ED });

		const dry = await planRollback(db, as(OWNER), input, LATER);
		expect(dry.suggestions).toEqual([theirs.id]);
		expect(dry.comments).toEqual([said.id]);
		expect(dry.requests).toEqual([request.id]);
		const done = await rollback(db, as(OWNER), { ...input, code: 'spam' }, LATER);
		expect(done.events.map((e) => e.type)).toEqual(['rollback', 'suggestion.reject']);

		expect(await loadSuggestion(db, theirs.id)).toMatchObject({
			state: 'rejected',
			decidedBy: OWNER
		});
		const comments = await db
			.prepare('SELECT id, hidden_at, hidden_by, hidden_reason FROM comments ORDER BY id')
			.all<{
				id: number;
				hidden_at: string | null;
				hidden_by: number | null;
				hidden_reason: string | null;
			}>();
		const row = (id: number) => comments.results.find((c) => c.id === id);
		expect(row(said.id)).toEqual({
			id: said.id,
			hidden_at: done.event.at,
			hidden_by: OWNER,
			hidden_reason: 'vandalism'
		});
		expect(row(shownAlready.id)).toMatchObject({ hidden_by: REV, hidden_reason: 'noise' });
		expect(row(before.id)?.hidden_at).toBeNull();
		expect(row(others.id)?.hidden_at).toBeNull();
		expect(await openRequests(db)).toEqual([]);
		expect(
			await db.prepare('SELECT state, second_by, closed_at FROM role_requests').first()
		).toEqual({ state: 'cancelled', second_by: OWNER, closed_at: done.event.at });

		// Hiding by a rollback is undone as any hiding is.
		await hideComment(db, as(OWNER), said.id, false);
		await chainOk(db);
	});

	it('is an editor’s, never on oneself or the owner, over a real window', async () => {
		await seed(db, word('aγula'));
		expect((await fails(planRollback(db, as(REV), input))).code).toBe('forbidden');
		expect((await fails(rollback(db, as(REV), input))).code).toBe('forbidden');
		expect((await fails(rollback(db, as(ED, { passkeyFresh: false }), input))).code).toBe(
			'forbidden'
		);
		expect((await fails(rollback(db, as(EVE), input))).problems).toEqual(['not your own changes']);
		expect((await fails(rollback(db, as(ED), { ...input, of: OWNER }))).code).toBe('forbidden');
		expect((await fails(rollback(db, as(ED), { ...input, of: 99 }))).code).toBe('not-found');
		expect(
			(await fails(rollback(db, as(ED), { ...input, from: input.to, to: input.from }))).code
		).toBe('invalid');
		expect((await fails(rollback(db, as(ED), { ...input, from: 'soon' }))).code).toBe('invalid');
		expect((await fails(rollback(db, as(ED), { ...input, reason: '' }))).code).toBe('invalid');
		expect((await fails(rollback(db, as(ED), { ...input, code: 'nope' as 'spam' }))).code).toBe(
			'invalid'
		);
		expect(await getEvent(db, 2)).toBeNull();
	});
});
