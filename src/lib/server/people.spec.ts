import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EVENT_TYPES } from '../events/event';
import {
	getProfile,
	listContributors,
	people,
	reviewDays,
	reviewedBy,
	roleHistory,
	tallyOf,
	workOf
} from './people';
import { freshDb } from './test/db';
import { seedPeople } from './test/people';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

describe('the contributors', () => {
	it('lists everyone who has done something, most first, and nobody else', async () => {
		const list = await listContributors(db);
		expect(list.items.map((p) => [p.id, p.accepted, p.reviews, p.changes])).toEqual([
			[1, 0, 3, 4],
			[3, 1, 1, 3],
			[2, 1, 0, 1],
			[5, 0, 0, 1]
		]);
		expect(list).toMatchObject({ total: 4, page: 1, pages: 1 });
	});

	it('pages the list', async () => {
		const second = await listContributors(db, { page: 2, size: 3 });
		expect(second.items.map((p) => p.id)).toEqual([5]);
		expect(second).toMatchObject({ total: 4, page: 2, pages: 2 });
	});

	it('gives a name, a role and a joined date only to those shown by name', async () => {
		const [one, , two] = (await listContributors(db)).items;
		expect(one.name?.latin).toEqual({ given: 'Batmend', father: 'Ganbaatar' });
		expect(one).toMatchObject({ role: 'owner', joined: '2026-11-27' });
		expect(two).toEqual({ id: 2, name: null, accepted: 1, reviews: 0, changes: 1 });
		expect(await getProfile(db, 2)).toEqual({ id: 2, name: null });
		expect(await getProfile(db, 99)).toBeNull();
	});

	it('gives the joined day as it was in Ulaanbaatar', async () => {
		const joined = async (at: string) => {
			await db.prepare('UPDATE users SET created_at = ? WHERE id = 1').bind(at).run();
			return ((await getProfile(db, 1)) as { joined: string }).joined;
		};
		const before = await db
			.prepare('SELECT created_at FROM users WHERE id = 1')
			.first<string>('created_at');
		// Midnight there is 16:00 in UTC.
		expect(await joined('2026-11-29T15:59:59.999Z')).toBe('2026-11-29');
		expect(await joined('2026-11-29T16:00:00.000Z')).toBe('2026-11-30');
		await joined(before!);
	});
});

describe("one contributor's work", () => {
	it('counts it', async () => {
		expect(await tallyOf(db, 3)).toEqual({ accepted: 1, reviews: 1, changes: 3 });
		expect(await tallyOf(db, 4)).toEqual({ accepted: 0, reviews: 0, changes: 0 });
	});

	it('counts the entries they reviewed by day, latest first, by where each stands now', async () => {
		const days = await reviewDays(db, 1);
		expect(days.reduce((n, d) => n + d.count, 0)).toBe(3);
		expect(days.map((d) => d.date)).toEqual([...days.map((d) => d.date)].sort().reverse());
		for (const d of days) expect(d.ruled + d.rejected).toBeLessThanOrEqual(d.count);
		expect(await reviewDays(db, 3)).toEqual([
			{ date: '2026-11-28', count: 1, ruled: 0, rejected: 0 }
		]);
		expect(await reviewDays(db, 4)).toEqual([]);
	});

	it('lists the entries they reviewed, latest first', async () => {
		const reviewed = await reviewedBy(db, 1, { total: 3, size: 2 });
		expect(reviewed.items).toHaveLength(2);
		expect(reviewed.items[0]).toMatchObject({ status: 'ruled', date: '2026-08-10' });
		expect(reviewed.pages).toBe(2);
		const mine = await reviewedBy(db, 3, { total: 1 });
		expect(mine.items).toEqual([
			{ id: 24818, bichig: 'ᠭᠠ', cyrillic: 'гаа', status: 'proposed', date: '2026-11-28' }
		]);
	});

	it('lists what they did, newest first, with the entry and whom it was about', async () => {
		const work = await workOf(db, 1, { total: 4 });
		expect(work.items.map((w) => w.type)).toEqual([
			'word.edit',
			'role.change',
			'suggestion.accept',
			'suggestion.accept'
		]);
		expect(work.items[0].entry).toMatchObject({ id: 45279, cyrillic: 'цахиур' });
		expect(work.items[1]).toMatchObject({
			entry: null,
			person: { id: 3, name: { cyrillic: { given: 'Дорж', father: 'Бат' } } },
			role: { from: 'contributor', to: 'reviewer' }
		});
		expect(work.items[2]).toMatchObject({ suggestion: 3, entry: { id: 24817 } });
	});

	it('leaves out the imports the dictionary began with', async () => {
		const work = await workOf(db, 1, { total: 4, size: 50 });
		expect(work.items.some((w) => w.type === 'word.import')).toBe(false);
		expect(work.items).toHaveLength(4);
	});

	it('pages what they did', async () => {
		const second = await workOf(db, 1, { total: 4, size: 3, page: 2 });
		expect(second.items.map((w) => w.type)).toEqual(['suggestion.accept']);
		expect(second.pages).toBe(2);
	});

	it('counts and pages their work from an index, never reading their imports', async () => {
		const work = EVENT_TYPES.filter((t) => t !== 'word.import')
			.map((t) => `'${t}'`)
			.join(', ');
		const plan = async (sql: string) =>
			(await db.prepare(`EXPLAIN QUERY PLAN ${sql}`).bind(1).all<{ detail: string }>()).results
				.map((r) => r.detail)
				.join(' | ');
		expect(
			await plan(`SELECT actor, COUNT(*) FROM events WHERE type IN (${work}) AND actor = ?`)
		).toContain('COVERING INDEX events_actor_type');
		expect(
			await plan(
				`SELECT id FROM events WHERE actor = ? AND type IN (${work}) ORDER BY +id DESC LIMIT 24`
			)
		).toContain('COVERING INDEX events_actor_type');
	});

	it('tells the history of their role, and who changed it', async () => {
		expect(await roleHistory(db, 3)).toMatchObject([
			{ from: 'contributor', to: 'reviewer', by: { id: 1 } }
		]);
		expect(await roleHistory(db, 1)).toEqual([]);
	});

	it('names people by number when they chose that, and numbers nobody has', async () => {
		const named = await people(db, [2, 3, 77]);
		expect(named[2]).toEqual({ id: 2, name: null });
		expect(named[3].name?.cyrillic?.given).toBe('Дорж');
		expect(named[77]).toEqual({ id: 77, name: null });
	});
});
