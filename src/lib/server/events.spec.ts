import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GENESIS } from '../events/hash';
import { all, first } from './db';
import {
	appendEvents,
	ChainBusy,
	eventsByActor,
	eventsByWord,
	getEvent,
	recentEvents,
	transact,
	verifyChain,
	type EventDraft
} from './events';
import { freshDb } from './test/db';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch([db.prepare('DELETE FROM events'), db.prepare('DELETE FROM users')]);
});

const draft = (n: number, over: Partial<EventDraft> = {}): EventDraft => ({
	actor: 1,
	type: 'suggestion.open',
	suggestionId: n,
	data: { kind: 'new', n },
	...over
});

describe('appendEvents', () => {
	it('chains events from the genesis hash', async () => {
		const [a] = await appendEvents(db, [draft(1)]);
		const [b, c] = await appendEvents(db, [draft(2), draft(3, { reason: 'why' })]);
		expect(a).toMatchObject({ id: 1, prevHash: GENESIS, data: { kind: 'new', n: 1 } });
		expect(b.prevHash).toBe(a.hash);
		expect(c).toMatchObject({ id: 3, prevHash: b.hash, reason: 'why' });
		expect(await getEvent(db, 3)).toEqual(c);
		expect(await verifyChain(db)).toEqual({ ok: true, checked: 3, head: { id: 3, hash: c.hash } });
	});

	it('writes the events and the other statements together, or nothing', async () => {
		await appendEvents(db, [draft(1)], () => [
			db.prepare("INSERT INTO users (id, created_at) VALUES (1, 'now')")
		]);
		expect(await first(db, 'SELECT id FROM users')).toEqual({ id: 1 });

		await expect(
			appendEvents(db, [draft(2), draft(3)], () => [
				db.prepare("INSERT INTO users (id, created_at) VALUES (2, 'now')"),
				db.prepare("INSERT INTO users (id, created_at) VALUES (1, 'again')")
			])
		).rejects.toThrow(/UNIQUE constraint failed: users\.id/);
		expect(await all(db, 'SELECT id FROM events')).toEqual([{ id: 1 }]);
		expect(await all(db, 'SELECT id FROM users')).toEqual([{ id: 1 }]);
	});

	it('retries when another append takes the head first', async () => {
		await appendEvents(db, [draft(1)]);
		let conflicts = 0;
		let raced = false;
		const { events } = await transact(
			db,
			async (head) => {
				if (!raced) {
					raced = true;
					// Someone else appends between this read of the head and this batch.
					await appendEvents(db, [draft(99)]);
				}
				return { events: [draft(2, { wordId: head.id })] };
			},
			{ onConflict: () => conflicts++ }
		);
		expect(conflicts).toBe(1);
		expect(events[0]).toMatchObject({ id: 3, wordId: 2 });
		expect((await getEvent(db, 2))?.suggestionId).toBe(99);
		expect((await verifyChain(db)).ok).toBe(true);
	});

	it('never forks under many concurrent appends', async () => {
		const results = await Promise.all(
			Array.from({ length: 12 }, (_, i) =>
				appendEvents(db, [draft(i)], undefined, { attempts: 30 })
			)
		);
		const ids = results.flat().map((e) => e.id);
		expect(new Set(ids).size).toBe(12);
		expect(await verifyChain(db)).toMatchObject({ ok: true, checked: 12 });
	});

	it('gives up after a bounded number of attempts', async () => {
		let n = 0;
		await expect(
			transact(
				db,
				async () => {
					await appendEvents(db, [draft(1000 + n++)]);
					return { events: [draft(1)] };
				},
				{ attempts: 3 }
			)
		).rejects.toBeInstanceOf(ChainBusy);
		expect(n).toBe(3);
	});

	it('refuses a change without an event', async () => {
		await expect(transact(db, () => ({ events: [] }))).rejects.toThrow(/no event/);
	});
});

describe('reading', () => {
	it('pages by word, by actor and newest first', async () => {
		for (let i = 1; i <= 7; i++) {
			await appendEvents(db, [
				draft(i, { type: 'word.edit', wordId: i % 2 ? 10 : 20, actor: i <= 3 ? 1 : 2 })
			]);
		}
		const p1 = await recentEvents(db, { limit: 3 });
		expect(p1.items.map((e) => e.id)).toEqual([7, 6, 5]);
		expect(p1.next).toBe(5);
		const p3 = await recentEvents(db, { limit: 3, before: 2 });
		expect(p3).toMatchObject({ next: null });
		expect(p3.items.map((e) => e.id)).toEqual([1]);
		expect((await eventsByWord(db, 10)).items.map((e) => e.id)).toEqual([7, 5, 3, 1]);
		const byActor = await eventsByActor(db, 2, { limit: 2 });
		expect(byActor.items.map((e) => e.id)).toEqual([7, 6]);
		expect((await eventsByActor(db, 2, { before: byActor.next })).items.map((e) => e.id)).toEqual([
			5, 4
		]);
	});
});

describe('verifyChain', () => {
	beforeEach(async () => {
		await appendEvents(db, [draft(1), draft(2), draft(3), draft(4)]);
	});

	it('catches a row whose data was changed', async () => {
		await db.prepare(`UPDATE events SET data = '{"kind":"edit","n":3}' WHERE id = 3`).run();
		expect(await verifyChain(db)).toEqual({ ok: false, id: 3, problem: 'hash' });
		expect(await verifyChain(db, { to: 2 })).toMatchObject({ ok: true, checked: 2 });
	});

	it('catches a rehashed row by the link after it', async () => {
		// Flip the first digit: overwriting it with a fixed one leaves a hash that starts with it as it was.
		await db
			.prepare(
				"UPDATE events SET hash = (CASE substr(hash, 1, 1) WHEN 'f' THEN 'e' ELSE 'f' END) || substr(hash, 2) WHERE id = 2"
			)
			.run();
		expect(await verifyChain(db)).toEqual({ ok: false, id: 2, problem: 'hash' });
		expect(await verifyChain(db, { from: 3 })).toEqual({ ok: false, id: 3, problem: 'prev_hash' });
	});

	it('catches a deleted row', async () => {
		await db.prepare('DELETE FROM events WHERE id = 2').run();
		expect(await verifyChain(db)).toEqual({ ok: false, id: 3, problem: 'gap' });
	});

	it('checks a range from the hash before it', async () => {
		expect(await verifyChain(db, { from: 2, to: 3 })).toMatchObject({ ok: true, checked: 2 });
	});
});
