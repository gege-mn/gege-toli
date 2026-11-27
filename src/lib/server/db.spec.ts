import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { all, batch, insertRows, LIMITS, page, scan } from './db';
import { freshDb, splitSql } from './test/db';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await db.prepare('CREATE TABLE t (id INTEGER PRIMARY KEY, a TEXT, b TEXT)').run();
});
afterAll(() => dispose());

describe('insertRows', () => {
	it('splits rows so no statement binds more than 100 parameters', async () => {
		await db.prepare('DELETE FROM t').run();
		const rows = Array.from({ length: 70 }, (_, i) => [i + 1, `a${i}`, null]);
		const statements = insertRows(db, 't', ['id', 'a', 'b'], rows);
		expect(statements).toHaveLength(3);
		await batch(db, statements);
		expect(await all(db, 'SELECT COUNT(*) AS n FROM t')).toEqual([{ n: 70 }]);
	});

	it('splits rows so no statement runs past 100 KB', () => {
		const big = 'ᠮ'.repeat(10_000);
		expect(
			insertRows(
				db,
				't',
				['id', 'a'],
				[
					[1, big],
					[2, big],
					[3, big],
					[4, big]
				]
			)
		).toHaveLength(2);
		expect(() => insertRows(db, 't', ['id', 'a'], [[1, big.repeat(4)]])).toThrow(/over 100 KB/);
	});

	it('refuses a batch over the per-invocation limit', async () => {
		const many = Array.from({ length: LIMITS.queries + 1 }, () => db.prepare('SELECT 1'));
		await expect(batch(db, many)).rejects.toThrow(/over D1's limit/);
	});
});

describe('paging', () => {
	it('pages newest first and oldest first, and scans everything', async () => {
		await db.prepare('DELETE FROM t').run();
		await batch(
			db,
			insertRows(
				db,
				't',
				['id', 'a'],
				Array.from({ length: 25 }, (_, i) => [i + 1, i % 2 ? 'odd' : 'even'])
			)
		);
		const sql = 'SELECT id FROM t WHERE a = ? AND {where}';
		const p = await page<{ id: number }>(db, sql, ['odd'], { limit: 5 });
		expect(p.items.map((r) => r.id)).toEqual([24, 22, 20, 18, 16]);
		const q = await page<{ id: number }>(db, sql, ['odd'], { limit: 5, after: 20 });
		expect(q).toEqual({ items: [22, 24].map((id) => ({ id })), next: null });
		const seen: number[] = [];
		for await (const rows of scan<{ id: number }>(db, 'SELECT id FROM t WHERE {where}', [], {
			size: 10
		}))
			seen.push(rows.length);
		expect(seen).toEqual([10, 10, 5]);
	});
});

describe('splitSql', () => {
	it('splits on semicolons outside strings and drops comments', () => {
		expect(
			splitSql("CREATE TABLE x (a TEXT); -- a; comment\nINSERT INTO x VALUES ('it''s; here');\n")
		).toEqual(['CREATE TABLE x (a TEXT)', "INSERT INTO x VALUES ('it''s; here')"]);
	});
});
