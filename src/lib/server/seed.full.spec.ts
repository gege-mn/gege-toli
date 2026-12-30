import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FIRST_OWN, type Definition } from '../definitions';
import { all } from './db';
import { counts } from './entries';
import { verifyChain } from './events';
import { seed } from './seed';
import { freshDb } from './test/db';

const root = join(import.meta.dirname, '../../..');
const dir = join(root, 'data/words');
const files = new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const contributors = readFileSync(join(root, 'data/contributors.jsonl'), 'utf8');
const readAny = (path: string) =>
	existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '';
const definitions = readAny('definitions/definitions.jsonl');
const changes = readAny('definitions/changes.jsonl');
const lineCount = [...files.values()].reduce((n, t) => n + t.split('\n').length - 1, 0);

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());

describe('seeding the whole of data/ and definitions/', () => {
	it('loads every entry with a chain that verifies end to end', { timeout: 300_000 }, async () => {
		const result = await seed(files, contributors, definitions, changes || undefined);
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
		const parsed = (text: string) =>
			text
				.split('\n')
				.filter(Boolean)
				.map((l) => JSON.parse(l) as Definition);
		const rejected = new Set(
			[...files.values()].flatMap((t) =>
				[...t.matchAll(/^\{"id":(\d+),.*"status":"rejected"/gm)].map((m) => Number(m[1]))
			)
		);
		const tied = new Set(
			parsed(definitions)
				.filter((d) => d.words.length > 0)
				.map((d) => d.n)
		);
		const set = new Set(tied);
		for (const { n, words, senses } of parsed(changes)) {
			const under = n < FIRST_OWN ? set.has(n) : words.some((id) => !rejected.has(id));
			if (senses.length > 0 && under) tied.add(n);
			else tied.delete(n);
		}
		expect(await all(db, 'SELECT COUNT(DISTINCT n) AS n FROM definitions')).toEqual([
			{ n: tied.size }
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
