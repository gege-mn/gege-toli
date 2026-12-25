import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { run as exec } from '../src/lib/server/db';
import { fixture, load } from '../src/lib/server/export/fixture.test-helper';
import { freshDb } from '../src/lib/server/test/db';
import { EXPORT_CRON, scheduled, SNAPSHOT_CRON } from './scheduled';

const wasm = await WebAssembly.compile(
	readFileSync(createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm'))
);

let env: Env;
let dispose: () => Promise<void>;
beforeAll(async () => {
	const fresh = await freshDb();
	env = { DB: fresh.db, FILES: fresh.files } as Env;
	dispose = fresh.dispose;
});
afterAll(() => dispose());

beforeEach(async () => {
	for (const t of ['events', 'words', 'reviews', 'search_keys', 'search_text', 'users']) {
		await exec(env.DB, `DELETE FROM ${t}`);
	}
	const listed = await env.FILES.list();
	if (listed.objects.length > 0) await env.FILES.delete(listed.objects.map((o) => o.key));
	const { words, contributors } = fixture(5);
	await load(env.DB, words, contributors);
});

const at = (iso: string) => Date.parse(iso);
const quiet = () => undefined;
const jobs = (lines: string[]) => lines.map((l) => JSON.parse(l) as Record<string, unknown>);

describe('the crons', () => {
	it('clean up and export at 03:00', async () => {
		const lines: string[] = [];
		const log = (l: string) => lines.push(l);
		const ran = await scheduled(env, EXPORT_CRON, at('2026-12-01T03:00:00Z'), wasm, log);
		expect(ran).toEqual(['cleanup', 'export']);
		expect(jobs(lines)).toMatchObject([{ job: 'cleanup' }, { job: 'export', skipped: false }]);
		expect(await env.FILES.head('export/head.json')).not.toBeNull();
		expect(await env.FILES.head('snapshots/manifest.json')).toBeNull();
	});

	it('take the month’s snapshot at 03:15 on the 1st, and leave it on the nights after', async () => {
		const lines: string[] = [];
		const log = (l: string) => lines.push(l);
		await scheduled(env, SNAPSHOT_CRON, at('2026-12-01T03:15:00Z'), wasm, log);
		await scheduled(env, SNAPSHOT_CRON, at('2026-12-02T03:15:00Z'), wasm, log);
		expect(jobs(lines)).toMatchObject([
			{ job: 'snapshot', skipped: false, month: '2026-12', missing: [] },
			{ job: 'snapshot', skipped: true, month: '2026-12' }
		]);
		const manifest = await (await env.FILES.get('snapshots/manifest.json'))?.text();
		expect(manifest).toContain('"date": "2026-12-01"');
	});

	it('take a month’s snapshot on a later night when the 1st’s failed', async () => {
		await scheduled(env, SNAPSHOT_CRON, at('2026-12-03T03:15:00Z'), wasm, quiet);
		const manifest = await (await env.FILES.get('snapshots/manifest.json'))?.text();
		expect(manifest).toContain('"date": "2026-12-03"');
	});

	it('leave the export alone when nothing changed', async () => {
		await scheduled(env, EXPORT_CRON, at('2026-12-01T03:00:00Z'), wasm, quiet);
		const lines: string[] = [];
		await scheduled(env, EXPORT_CRON, at('2026-12-02T03:00:00Z'), wasm, (l) => lines.push(l));
		expect(jobs(lines)[1]).toMatchObject({ job: 'export', skipped: true });
	});

	it('run every job though one fails, then fail', async () => {
		await exec(env.DB, "UPDATE events SET reason = 'changed' WHERE id = 2");
		const lines: string[] = [];
		const log = (l: string) => lines.push(l);
		await expect(
			scheduled(env, EXPORT_CRON, at('2026-12-01T03:00:00Z'), wasm, log)
		).rejects.toThrow('the cron failed');
		expect(jobs(lines).map((j) => j.job)).toEqual(['cleanup', 'export']);
		expect(jobs(lines)[1].error).toMatch(/event 2/);
	});

	it('fail a night whose snapshot could not be taken', async () => {
		await env.FILES.put('snapshots/manifest.json', 'broken');
		await expect(
			scheduled(env, SNAPSHOT_CRON, at('2026-12-01T03:15:00Z'), wasm, quiet)
		).rejects.toThrow('the cron failed');
	});

	it('refuse a cron they do not know', async () => {
		await expect(scheduled(env, '* * * * *', Date.now(), wasm, quiet)).rejects.toThrow(/no job/);
	});

	it('publish nothing from an empty log', async () => {
		for (const t of ['events', 'words', 'users']) await exec(env.DB, `DELETE FROM ${t}`);
		await scheduled(env, EXPORT_CRON, at('2026-12-01T03:00:00Z'), wasm, quiet);
		await scheduled(env, SNAPSHOT_CRON, at('2026-12-01T03:15:00Z'), wasm, quiet);
		expect((await env.FILES.list()).objects).toEqual([]);
	});

	it('are the crons wrangler.jsonc declares', () => {
		const config = readFileSync(join(import.meta.dirname, '../wrangler.jsonc'), 'utf8');
		const crons = /"crons":\s*(\[[^\]]*\])/.exec(config)?.[1] ?? '[]';
		expect(JSON.parse(crons)).toEqual([EXPORT_CRON, SNAPSHOT_CRON]);
	});
});
