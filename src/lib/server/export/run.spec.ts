import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eventFile } from '../../events/event';
import type { Word } from '../../words';
import { run as exec } from '../db';
import { changeEntry } from '../entries';
import { appendEvents } from '../events';
import { freshDb } from '../test/db';
import { checkExport, fixture, load, readExport, recorded } from './fixture.test-helper';
import type { Head } from './head';
import { runExport } from './run';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());

const TABLES = ['events', 'words', 'reviews', 'search_keys', 'search_text', 'users'];
const { words, contributors } = fixture();
const now = () => new Date('2026-11-28T03:00:00.000Z');

async function clear() {
	for (const t of TABLES) await exec(db, `DELETE FROM ${t}`);
	let listed = await files.list();
	while (listed.objects.length > 0) {
		await files.delete(listed.objects.map((o) => o.key));
		listed = await files.list();
	}
}

beforeEach(async () => {
	await clear();
	await load(db, words, contributors);
});

const firstWord = () => JSON.parse(words.get('a.jsonl')?.split('\n')[0] ?? '') as Word;

describe('runExport', () => {
	it('writes data/ back byte for byte, and passes every check', { timeout: 30_000 }, async () => {
		const result = await runExport({ DB: db, FILES: files }, { now });
		const out = await readExport(files);
		for (const [name, text] of words) expect(out.files.get(`words/${name}`)).toBe(text);
		expect(out.files.get('contributors.jsonl')).toBe(contributors);
		expect([...out.files.keys()].filter((k) => k.startsWith('words/')).length).toBe(words.size);
		expect([...out.files.keys()].filter((k) => k.startsWith('events/'))).toEqual([
			'events/0000001.jsonl'
		]);
		expect(await checkExport(out.files, out.head)).toEqual([]);

		const head = JSON.parse(out.head ?? '') as Head;
		const count = [...words.values()].reduce((n, t) => n + t.split('\n').length - 1, 0);
		expect(head).toMatchObject({
			event: count,
			exported: '2026-11-28T03:00:00.000Z',
			words: count
		});
		expect(result).toMatchObject({ skipped: false, event: count, words: count, events: count });
	});

	it('pages through the tables a few rows at a time to the same files', async () => {
		await runExport({ DB: db, FILES: files }, { now });
		const whole = await readExport(files);
		await clear();
		await load(db, words, contributors);
		await runExport({ DB: db, FILES: files }, { now, pageSize: 7 });
		expect(await readExport(files)).toEqual(whole);
	});

	it('writes the head last, then removes what the export no longer has', async () => {
		await files.put('export/words/zz.jsonl', 'left over\n');
		const { bucket, log } = recorded(files);
		const result = await runExport({ DB: db, FILES: bucket }, { now });
		const head = log.indexOf('put export/head.json');
		expect(head).toBe(log.length - 2);
		expect(log.at(-1)).toBe('delete export/words/zz.jsonl');
		expect(log.slice(0, head).every((l) => l.startsWith('put export/'))).toBe(true);
		expect(result.removed).toEqual(['export/words/zz.jsonl']);
		expect(await files.head('export/words/zz.jsonl')).toBeNull();
	});

	it('puts up each letter’s file when the next begins, and other.jsonl at the end', async () => {
		const outside = [
			{ id: 900_001, bichig: '\u1810' },
			{ id: 900_002, bichig: '\u1843' }
		].map((o) => ({ ...firstWord(), ...o }));
		for (const w of outside) {
			await exec(
				db,
				`INSERT INTO words (id, doc, bichig, status, needs_split, version, last_event, updated_at)
				 VALUES (?, ?, ?, 'unchecked', 0, 1, 1, '2026-11-28')`,
				w.id,
				JSON.stringify(w),
				w.bichig
			);
		}
		const { bucket, log } = recorded(files);
		const reading = new Proxy(db, {
			get(target, prop) {
				if (prop !== 'prepare') return Reflect.get(target, prop) as unknown;
				return (sql: string) => {
					if (sql.includes('ORDER BY bichig')) log.push('read');
					return target.prepare(sql);
				};
			}
		});
		await runExport({ DB: reading, FILES: bucket }, { now, pageSize: 10 });
		const put = (file: string) => log.indexOf(`put export/words/${file}.jsonl`);
		const letters = ['a', 'e', 'na', 'qa', 'cha'].map(put);
		expect(letters).toEqual([...letters].sort((a, b) => a - b));
		expect(log.slice(put('a'), put('e'))).toContain('read');
		expect(put('qa')).toBeLessThan(log.lastIndexOf('read'));
		expect(put('other')).toBeGreaterThan(log.lastIndexOf('read'));

		const out = await readExport(files);
		for (const [name, text] of words) expect(out.files.get(`words/${name}`)).toBe(text);
		expect(
			(out.files.get('words/other.jsonl') ?? '')
				.trimEnd()
				.split('\n')
				.map((l) => (JSON.parse(l) as Word).id)
		).toEqual([900_001, 900_002]);
	});

	it('skips when the head and the contributors are unchanged, and not otherwise', async () => {
		await runExport({ DB: db, FILES: files }, { now });
		const { bucket, log } = recorded(files);
		const quiet = await runExport({ DB: db, FILES: bucket }, { now });
		expect(quiet.skipped).toBe(true);
		expect(log).toEqual([]);

		await exec(db, "UPDATE users SET display = 'numbered' WHERE id = 1");
		const renamed = await runExport({ DB: db, FILES: bucket }, { now });
		expect(renamed.skipped).toBe(false);
		expect((await readExport(files)).files.get('contributors.jsonl')).toBe('{"id":1}\n');
	});

	it('exports again when a listed file has gone', async () => {
		await runExport({ DB: db, FILES: files }, { now });
		await files.delete('export/words/qa.jsonl');
		const result = await runExport({ DB: db, FILES: files }, { now });
		expect(result.skipped).toBe(false);
		expect((await readExport(files)).files.get('words/qa.jsonl')).toBe(words.get('qa.jsonl'));
	});

	it('follows a change with its event, at the end of the log', async () => {
		await runExport({ DB: db, FILES: files }, { now });
		const word = firstWord();
		const { id, event } = await changeEntry(db, {
			type: 'word.edit',
			actor: 1,
			id: word.id,
			doc: {
				...word,
				status: 'checked',
				reviews: [{ by: 1, date: '2026-12-02', basis: 'reviewed' }]
			}
		});
		const result = await runExport({ DB: db, FILES: files }, { now });
		expect(result).toMatchObject({ skipped: false, event: event.id });
		const out = await readExport(files);
		expect(await checkExport(out.files, out.head)).toEqual([]);
		expect(out.files.get('words/a.jsonl')).toContain(`{"id":${id},`);
		expect(out.files.get('words/a.jsonl')).toContain('"status":"checked","reviews":[{"by":1');
		const log = out.files.get(`events/${eventFile(event.id)}`) ?? '';
		expect(JSON.parse(log.trimEnd().split('\n').at(-1) ?? '')).toMatchObject({
			id: event.id,
			type: 'word.edit',
			word: word.id
		});
	});

	it('credits contributors by policy: shown by name, by number, or blocked', async () => {
		const name = JSON.stringify({ bichig: { given: 'ᠪᠠ', father: 'ᠪᠠ' } });
		await exec(
			db,
			`INSERT INTO users (id, role, name, display, created_at, blocked_at, blocked_reason)
			 VALUES (2, 'contributor', ?1, 'named', '2026-11-27', NULL, NULL),
			        (3, 'contributor', ?1, 'numbered', '2026-11-27', NULL, NULL),
			        (4, 'contributor', ?1, 'named', '2026-11-27', '2026-11-28', 'spam'),
			        (6, 'contributor', NULL, 'named', '2026-11-27', NULL, NULL)`,
			name
		);
		await exec(db, "UPDATE users SET email = 'someone@example.com' WHERE id = 2");
		await runExport({ DB: db, FILES: files }, { now });
		const text = (await readExport(files)).files.get('contributors.jsonl') ?? '';
		const lines = text
			.trimEnd()
			.split('\n')
			.map((l) => JSON.parse(l) as { id: number });
		expect(lines.map((l) => Object.keys(l).join())).toEqual([
			'id,name',
			'id,name',
			'id',
			'id,name',
			'id',
			'id'
		]);
		expect(text).not.toContain('example.com');
		expect(text).not.toContain('spam');
	});

	it('reads an entry changed after the head as it stood at the head', async () => {
		const word = firstWord();
		// A change whose words row landed but whose event is past the head the export read.
		const later = { ...word, roman: word.roman, status: 'checked' as const };
		const { id: last } = (await db.prepare('SELECT MAX(id) AS id FROM events').first<{
			id: number;
		}>()) ?? { id: 0 };
		await exec(
			db,
			'UPDATE words SET doc = ?, status = ?, last_event = ? WHERE id = ?',
			JSON.stringify(later),
			'checked',
			last + 1,
			word.id
		);
		await runExport({ DB: db, FILES: files }, { now });
		expect((await readExport(files)).files.get('words/a.jsonl')).toBe(words.get('a.jsonl'));
	});

	it('leaves out an entry created after the head', async () => {
		const word = firstWord();
		const { id: last } = (await db
			.prepare('SELECT MAX(id) AS id FROM events')
			.first<{ id: number }>()) ?? { id: 0 };
		await exec(
			db,
			`INSERT INTO words (id, doc, bichig, status, needs_split, version, last_event, updated_at)
			 VALUES (999999, ?, ?, 'unchecked', 0, 1, ?, '2026-11-28')`,
			JSON.stringify({ ...word, id: 999999 }),
			word.bichig,
			last + 1
		);
		const result = await runExport({ DB: db, FILES: files }, { now });
		expect((await readExport(files)).files.get('words/a.jsonl')).toBe(words.get('a.jsonl'));
		expect(result.words).toBe(result.events);
	});

	it('refuses to publish a broken chain, and keeps the export it had', async () => {
		await runExport({ DB: db, FILES: files }, { now });
		const before = await readExport(files);
		await appendEvents(db, [{ actor: 1, type: 'suggestion.propose', data: {} }]);
		await exec(db, "UPDATE events SET reason = 'changed' WHERE id = 3");
		await expect(runExport({ DB: db, FILES: files }, { now })).rejects.toThrow(/event 3/);
		expect((await readExport(files)).head).toBe(before.head);
	});
});
