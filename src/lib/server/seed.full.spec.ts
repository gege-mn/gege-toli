import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { all } from './db';
import { counts } from './entries';
import { verifyChain } from './events';
import { seed } from './seed';
import { freshDb } from './test/db';

const root = join(import.meta.dirname, '../../..');
const dir = join(root, 'data/words');
const files = new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const contributors = readFileSync(join(root, 'data/contributors.jsonl'), 'utf8');
const defined = join(root, 'definitions/definitions.jsonl');
const definitions = existsSync(defined) ? readFileSync(defined, 'utf8') : '';
const lineCount = [...files.values()].reduce((n, t) => n + t.split('\n').length - 1, 0);

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());

describe('seeding the whole of data/ and definitions/', () => {
	it('loads every entry with a chain that verifies end to end', { timeout: 300_000 }, async () => {
		const result = await seed(files, contributors, definitions);
		for (let i = 0; i < result.statements.length; i += 50) {
			await db.batch(result.statements.slice(i, i + 50).map((s) => db.prepare(s)));
		}

		const verdict = await verifyChain(db);
		expect(verdict).toEqual({ ok: true, checked: lineCount, head: result.head });
		const total = await counts(db);
		expect(total.total).toBe(lineCount);
		expect(await all(db, 'SELECT COUNT(*) AS n FROM users')).toEqual([
			{ n: contributors.trimEnd().split('\n').length }
		]);
		expect(await all(db, 'SELECT COUNT(*) AS n FROM search_text')).toEqual([{ n: lineCount }]);
		expect(await all(db, 'SELECT COUNT(DISTINCT word_id) AS n FROM search_keys')).toEqual([
			{ n: lineCount }
		]);
		expect(await all(db, 'SELECT COUNT(DISTINCT n) AS n FROM definitions')).toEqual([
			{ n: definitions.split('\n').filter((l) => l !== '' && !l.includes('"words":[]')).length }
		]);
		const byStatus = [...files.values()]
			.flatMap((t) => t.trimEnd().split('\n'))
			.reduce<Record<string, number>>((m, l) => {
				const s = (JSON.parse(l) as { status: string }).status;
				m[s] = (m[s] ?? 0) + 1;
				return m;
			}, {});
		expect(total).toMatchObject(byStatus);
		console.log(`seeded ${lineCount} entries; head ${verdict.ok && verdict.head.hash}`);
	});
});
