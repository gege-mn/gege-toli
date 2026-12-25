import { toScript } from '@gege-mn/mongol-bichig';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import { describe, expect, it } from 'vitest';
import type { Contributor } from '../../contributors';
import type { Word } from '../../words';

const wasmPath = createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm');
const wasm = await WebAssembly.compile(readFileSync(wasmPath));
const { buildSqlite, openSqlite } = await import('./sqlite');

const words: Word[] = [
	{
		id: 2,
		lang: 'mn',
		bichig: toScript('aγula-yin'),
		roman: 'aγula-yin',
		cyrillic: ['уулын', 'хад, уулийн'],
		kind: 'form',
		status: 'checked',
		misspellings: [{ roman: 'aγulayin', bichig: toScript('aγulayin') }],
		reviews: [
			{ by: 1, date: '2026-11-27', basis: 'reviewed' },
			{ by: 2, date: '2026-12-01', basis: 'rule' }
		]
	},
	{
		id: 1,
		lang: 'mn',
		bichig: toScript('aγula'),
		roman: 'aγula',
		cyrillic: ['уул'],
		kind: 'word',
		pos: ['noun', 'adverb'],
		status: 'unchecked',
		unstableN: true
	},
	{
		id: 100_001,
		lang: 'mn',
		bichig: toScript('mongγol'),
		roman: 'mongγol',
		cyrillic: ['Монгол Улс'],
		short: ['МУ', 'БНМАУ'],
		en: 'Mongolia',
		kind: 'name',
		names: ['country'],
		code: 'MN',
		status: 'unchecked'
	},
	{
		id: 100_002,
		lang: 'mn',
		bichig: toScript('orqun'),
		roman: 'orqun',
		cyrillic: ['Орхон'],
		kind: 'name',
		names: ['aimag', 'soum', 'river'],
		within: { soum: [100_003], river: [100_001, 100_003] },
		status: 'unchecked'
	},
	{
		id: 100_004,
		lang: 'mn',
		bichig: toScript('dorji'),
		roman: 'dorji',
		cyrillic: ['Дорж'],
		kind: 'name',
		names: ['person'],
		origin: ['sa', 'bo'],
		bearers: 11_875,
		status: 'unchecked',
		variantOf: 100_005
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
	it('builds a file that opens and answers queries', async () => {
		const bytes = await buildSqlite(
			{ words, contributors, meta: { event: 2, hash: 'a'.repeat(64), date: '2026-12-01' } },
			wasm
		);
		expect(new TextDecoder().decode(bytes.slice(0, 15))).toBe('SQLite format 3');

		const SQL = await initSqlJs();
		const db = new SQL.Database(bytes);
		const all = (sql: string, params: (string | number)[] = []) => db.exec(sql, params)[0]?.values;

		expect(all('PRAGMA user_version')).toEqual([[1]]);
		expect(all('PRAGMA integrity_check')).toEqual([['ok']]);
		expect(all('SELECT value FROM meta WHERE key = ?', ['event'])).toEqual([['2']]);
		expect(
			all(
				`SELECT w.id, w.roman, w.unstable_n, w.status FROM cyrillic c JOIN words w ON w.id = c.word_id
				 WHERE c.spelling = ?`,
				['хад, уулийн']
			)
		).toEqual([[2, 'aγula-yin', 0, 'checked']]);
		expect(
			all('SELECT word_id, contributor, date, basis FROM reviews ORDER BY word_id, position')
		).toEqual([
			[2, 1, '2026-11-27', 'reviewed'],
			[2, 2, '2026-12-01', 'rule']
		]);
		expect(all('SELECT spelling FROM cyrillic WHERE word_id = 2 ORDER BY position')).toEqual([
			['уулын'],
			['хад, уулийн']
		]);
		expect(
			all('SELECT word_id FROM misspellings WHERE bichig = ?', [toScript('aγulayin')])
		).toEqual([[2]]);
		expect(all('SELECT id, unstable_n FROM words WHERE bichig = ?', [toScript('aγula')])).toEqual([
			[1, 1]
		]);
		expect(all('SELECT word_id, position, pos FROM pos ORDER BY 1, 2')).toEqual([
			[1, 1, 'noun'],
			[1, 2, 'adverb']
		]);
		expect(all('SELECT bichig, cyrillic, latin FROM contributors ORDER BY id')).toEqual([
			[`${toScript('bayatur')} ${toScript('dorji')}`, null, 'Baatar Dorj'],
			[null, null, null]
		]);
		db.close();
	});

	it('holds what a name says of itself, a list in a table of its own', async () => {
		const SQL = await initSqlJs();
		const db = new SQL.Database(await buildSqlite({ words, contributors }, wasm));
		const all = (sql: string) => db.exec(sql)[0]?.values;

		expect(
			all('SELECT id, en, code, bearers, variant_of FROM words WHERE id > 100000 ORDER BY id')
		).toEqual([
			[100_001, 'Mongolia', 'MN', null, null],
			[100_002, null, null, null, null],
			[100_004, null, null, 11_875, 100_005]
		]);
		expect(all('SELECT word_id, spelling FROM short ORDER BY word_id, position')).toEqual([
			[100_001, 'МУ'],
			[100_001, 'БНМАУ']
		]);
		expect(all("SELECT word_id FROM names WHERE name_of = 'river'")).toEqual([[100_002]]);
		expect(all('SELECT name_of FROM names WHERE word_id = 100002 ORDER BY 1')).toEqual([
			['aimag'],
			['river'],
			['soum']
		]);
		expect(all('SELECT word_id, name_of, place_id FROM lies_in ORDER BY 2, 3')).toEqual([
			[100_002, 'river', 100_001],
			[100_002, 'river', 100_003],
			[100_002, 'soum', 100_003]
		]);
		expect(all('SELECT word_id, lang FROM origin ORDER BY word_id, position')).toEqual([
			[100_004, 'sa'],
			[100_004, 'bo']
		]);
		db.close();
	});

	it('writes the file in place, held once, and copies one that outgrows its room', async () => {
		const SQL = await initSqlJs();
		const many = Array.from({ length: 1500 }, (_, i) => ({ ...words[1], id: i + 1 }));
		const built = async (room: number) => {
			const builder = await openSqlite(wasm, room);
			builder.addWords(many);
			const file = builder.finish({ words: many.length });
			builder.close();
			const db = new SQL.Database(file);
			expect(db.exec('PRAGMA integrity_check')[0].values).toEqual([['ok']]);
			expect(db.exec('SELECT COUNT(*) FROM words')[0].values).toEqual([[many.length]]);
			db.close();
			return file;
		};
		const room = 1024 * 1024;
		const inPlace = await built(room);
		expect(inPlace.buffer.byteLength).toBe(room);
		expect(inPlace.byteLength).toBeLessThan(room);
		expect((await built(64 * 1024)).byteLength).toBe(inPlace.byteLength);
	});

	it('builds again in the same isolate', async () => {
		const bytes = await buildSqlite({ words: [], contributors: [] }, wasm);
		expect(bytes.byteLength).toBeGreaterThan(0);
	});
});
