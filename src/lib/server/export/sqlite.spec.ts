import { toScript } from '@gege-mn/mongol-bichig';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import { describe, expect, it } from 'vitest';
import type { Contributor } from '../../contributors';
import type { Word } from '../../words';
import { chain } from './chain.test-helper';
import { publicEvent } from './events';

const wasmPath = createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm');
const wasm = await WebAssembly.compile(readFileSync(wasmPath));
const { buildSqlite } = await import('./sqlite');

const words: Word[] = [
	{
		id: 2,
		lang: 'mn',
		bichig: toScript('aγula-yin'),
		roman: 'aγula-yin',
		cyrillic: ['уулын', 'уулийн'],
		kind: 'form',
		status: 'ruled',
		misspellings: [{ roman: 'aγulayin', bichig: toScript('aγulayin') }],
		review: { by: 1, date: '2026-11-27', basis: 'reviewed' }
	},
	{
		id: 1,
		lang: 'mn',
		bichig: toScript('aγula'),
		roman: 'aγula',
		cyrillic: ['уул'],
		kind: 'stem',
		pos: 'noun',
		status: 'unreviewed',
		unstableN: true
	}
];
const contributors: Contributor[] = [
	{
		id: 1,
		name: {
			bichig: { given: toScript('bayatur'), father: toScript('dorji') },
			latin: { given: 'Baatar', father: 'Dorj' }
		}
	},
	{ id: 2 }
];

describe('buildSqlite', () => {
	it('builds a file that opens and answers queries through its indexes', async () => {
		const events = (
			await chain([
				{ type: 'word.import', word_id: 1, data: { doc: words[1] } },
				{ type: 'word.import', word_id: 2, data: { doc: words[0] }, reason: 'first' }
			])
		).map(publicEvent);
		const bytes = await buildSqlite(
			{ words, contributors, events, meta: { event: 2, hash: events[1].hash, date: '2026-12-01' } },
			wasm
		);
		expect(new TextDecoder().decode(bytes.slice(0, 15))).toBe('SQLite format 3');

		const SQL = await initSqlJs();
		const db = new SQL.Database(bytes);
		const one = (sql: string, params: (string | number)[] = []) => db.exec(sql, params)[0]?.values;

		expect(one('PRAGMA user_version')).toEqual([[1]]);
		expect(one('SELECT value FROM meta WHERE key = ?', ['event'])).toEqual([['2']]);
		expect(
			one(
				`SELECT w.id, w.roman, w.unstable_n, w.review_by FROM cyrillic c JOIN words w ON w.id = c.word_id
				 WHERE c.spelling = ?`,
				['уулийн']
			)
		).toEqual([[2, 'aγula-yin', 0, 1]]);
		expect(one('SELECT spelling FROM cyrillic WHERE word_id = 2 ORDER BY position')).toEqual([
			['уулын'],
			['уулийн']
		]);
		expect(
			one('SELECT word_id FROM misspellings WHERE bichig = ?', [toScript('aγulayin')])
		).toEqual([[2]]);
		expect(
			one('SELECT id, pos, unstable_n FROM words WHERE bichig = ?', [toScript('aγula')])
		).toEqual([[1, 'noun', 1]]);
		expect(one('SELECT bichig, cyrillic, latin FROM contributors ORDER BY id')).toEqual([
			[`${toScript('bayatur')} ${toScript('dorji')}`, null, 'Baatar Dorj'],
			[null, null, null]
		]);
		expect(one('SELECT word_id, reason, hash FROM events WHERE id = 2')).toEqual([
			[2, 'first', events[1].hash]
		]);
		expect(JSON.parse(String(one('SELECT data FROM events WHERE id = 1')?.[0][0]))).toEqual({
			doc: words[1]
		});

		const plan = one("EXPLAIN QUERY PLAN SELECT * FROM cyrillic WHERE spelling = 'уул'");
		expect(String(plan)).toMatch(/cyrillic_spelling/);
		db.close();
	});

	it('builds again in the same isolate', async () => {
		const bytes = await buildSqlite({ words: [], contributors: [], events: [] }, wasm);
		expect(bytes.byteLength).toBeGreaterThan(0);
	});
});
