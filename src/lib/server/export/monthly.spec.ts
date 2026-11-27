import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Word } from '../../words';
import { run as exec } from '../db';
import { freshDb } from '../test/db';
import { renderCsv } from './csv';
import { fixture, load, recorded } from './fixture.test-helper';
import { parseManifest } from './manifest';
import { runSnapshot } from './monthly';
import { renderWordsJsonl } from './shards';

const wasm = await WebAssembly.compile(
	readFileSync(createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm'))
);

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());

const { words, contributors } = fixture(10);
const all = [...words.values()].flatMap((t) =>
	t
		.trimEnd()
		.split('\n')
		.map((l) => JSON.parse(l) as Word)
);
const on = (date: string) => () => new Date(`${date}T03:00:00.000Z`);
const get = async (key: string) =>
	new Uint8Array((await (await files.get(key))?.arrayBuffer()) ?? []);
const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');

beforeEach(async () => {
	for (const t of ['events', 'words', 'search_keys', 'search_text', 'users']) {
		await exec(db, `DELETE FROM ${t}`);
	}
	const listed = await files.list();
	if (listed.objects.length > 0) await files.delete(listed.objects.map((o) => o.key));
	await load(db, words, contributors);
});

describe('runSnapshot', () => {
	it('writes the three files, their sums and the manifest', { timeout: 30_000 }, async () => {
		const { bucket, log } = recorded(files);
		const r = await runSnapshot({ DB: db, FILES: bucket }, { wasm, now: on('2026-12-01') });
		expect(r).toMatchObject({ skipped: false, missing: [] });
		const base = 'snapshots/2026-12/gege-toli-2026-12-01';
		expect(log).toEqual([
			`put ${base}.jsonl.gz`,
			`put ${base}.csv.gz`,
			`put ${base}.sqlite.gz`,
			'put snapshots/2026-12/SHA256SUMS',
			'put snapshots/manifest.json'
		]);

		expect(gunzipSync(await get(`${base}.jsonl.gz`)).toString('utf8')).toBe(renderWordsJsonl(all));
		expect(gunzipSync(await get(`${base}.csv.gz`)).toString('utf8')).toBe(renderCsv(all));

		const SQL = await initSqlJs();
		const sqlite = new SQL.Database(gunzipSync(await get(`${base}.sqlite.gz`)));
		const one = (sql: string) => sqlite.exec(sql)[0]?.values;
		expect(one('SELECT COUNT(*) FROM words')).toEqual([[all.length]]);
		expect(one('SELECT COUNT(*) FROM events')).toEqual([[all.length]]);
		expect(one('SELECT COUNT(*) FROM contributors')).toEqual([[1]]);
		expect(one("SELECT value FROM meta WHERE key = 'date'")).toEqual([['2026-12-01']]);
		expect(one("SELECT value FROM meta WHERE key = 'event'")).toEqual([[String(all.length)]]);
		expect(one('PRAGMA integrity_check')).toEqual([['ok']]);
		sqlite.close();

		const manifest = parseManifest(new TextDecoder().decode(await get('snapshots/manifest.json')));
		expect(manifest.snapshots).toHaveLength(1);
		const [snap] = manifest.snapshots;
		expect(snap).toMatchObject({ month: '2026-12', date: '2026-12-01' });
		expect(snap.files.map((f) => f.name)).toEqual([
			'SHA256SUMS',
			'gege-toli-2026-12-01.csv.gz',
			'gege-toli-2026-12-01.jsonl.gz',
			'gege-toli-2026-12-01.sqlite.gz'
		]);
		for (const f of snap.files) {
			const bytes = await get(`snapshots/2026-12/${f.name}`);
			expect([bytes.length, sha(bytes)]).toEqual([f.bytes, f.sha256]);
		}
		const sums = new TextDecoder().decode(await get('snapshots/2026-12/SHA256SUMS'));
		expect(sums.trimEnd().split('\n')).toEqual(
			snap.files.filter((f) => f.name !== 'SHA256SUMS').map((f) => `${f.sha256}  ${f.name}`)
		);
	});

	it('changes nothing when run again in the same month', { timeout: 30_000 }, async () => {
		await runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2026-12-01') });
		const before = await get('snapshots/manifest.json');
		const { bucket, log } = recorded(files);
		const again = await runSnapshot({ DB: db, FILES: bucket }, { wasm, now: on('2026-12-02') });
		expect(again).toMatchObject({ skipped: true, snapshot: { date: '2026-12-01' } });
		expect(log).toEqual([]);
		expect(await get('snapshots/manifest.json')).toEqual(before);
	});

	it(
		'builds the month again when a file is missing, and clears what it replaced',
		{ timeout: 30_000 },
		async () => {
			await runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2026-12-01') });
			await files.delete('snapshots/2026-12/gege-toli-2026-12-01.csv.gz');
			const r = await runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2026-12-02') });
			expect(r.skipped).toBe(false);
			expect(r.removed.sort()).toEqual([
				'snapshots/2026-12/gege-toli-2026-12-01.jsonl.gz',
				'snapshots/2026-12/gege-toli-2026-12-01.sqlite.gz'
			]);
			const manifest = parseManifest(
				new TextDecoder().decode(await get('snapshots/manifest.json'))
			);
			expect(manifest.snapshots.map((s) => s.date)).toEqual(['2026-12-02']);
		}
	);

	it('keeps every month, newest first', { timeout: 30_000 }, async () => {
		await runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2026-12-01') });
		await runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2027-01-01') });
		const manifest = parseManifest(new TextDecoder().decode(await get('snapshots/manifest.json')));
		expect(manifest.snapshots.map((s) => s.month)).toEqual(['2027-01', '2026-12']);
		expect(await files.head('snapshots/2026-12/SHA256SUMS')).not.toBeNull();
	});

	it('goes out without the SQLite file when it outgrows its budget, and says so', async () => {
		const r = await runSnapshot(
			{ DB: db, FILES: files },
			{ wasm, now: on('2026-12-01'), sqliteBytes: 64 * 1024 }
		);
		expect(r.missing).toEqual(['gege-toli-2026-12-01.sqlite.gz: over 65536 bytes']);
		expect(r.snapshot.files.map((f) => f.name)).toEqual([
			'SHA256SUMS',
			'gege-toli-2026-12-01.csv.gz',
			'gege-toli-2026-12-01.jsonl.gz'
		]);
		expect(await files.head('snapshots/2026-12/gege-toli-2026-12-01.sqlite.gz')).toBeNull();
		const sums = new TextDecoder().decode(await get('snapshots/2026-12/SHA256SUMS'));
		expect(sums).not.toContain('sqlite');
	});

	it('refuses to overwrite a manifest it cannot read', async () => {
		await files.put('snapshots/manifest.json', 'not json');
		await expect(
			runSnapshot({ DB: db, FILES: files }, { wasm, now: on('2026-12-01') })
		).rejects.toThrow();
		expect(await (await files.get('snapshots/manifest.json'))?.text()).toBe('not json');
	});
});
