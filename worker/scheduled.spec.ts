import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { run as exec } from '../src/lib/server/db';
import { fixture, load } from '../src/lib/server/export/fixture.test-helper';
import { freshDb } from '../src/lib/server/test/db';
import { nightly } from './scheduled';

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
	for (const t of ['events', 'words', 'search_keys', 'search_text', 'users']) {
		await exec(env.DB, `DELETE FROM ${t}`);
	}
	const listed = await env.FILES.list();
	if (listed.objects.length > 0) await env.FILES.delete(listed.objects.map((o) => o.key));
	const { words, contributors } = fixture(5);
	await load(env.DB, words, contributors);
});

const at = (iso: string) => Date.parse(iso);

describe('the nightly cron', () => {
	it(
		'cleans up, exports, and takes the month’s snapshot on the 1st',
		{ timeout: 30_000 },
		async () => {
			const lines: string[] = [];
			const ran = await nightly(env, at('2026-12-01T03:00:00Z'), wasm, (l) => lines.push(l));
			expect(ran).toEqual(['cleanup', 'export', 'snapshot']);
			expect(await env.FILES.head('export/head.json')).not.toBeNull();
			const manifest = await (await env.FILES.get('snapshots/manifest.json'))?.text();
			expect(manifest).toContain('"date": "2026-12-01"');
			expect(lines.map((l) => JSON.parse(l) as object)).toMatchObject([
				{ job: 'cleanup' },
				{ job: 'export', skipped: false },
				{ job: 'snapshot', skipped: false, month: '2026-12' }
			]);
		}
	);

	it(
		'leaves the month alone on the nights after, and the export too when nothing changed',
		{ timeout: 30_000 },
		async () => {
			await nightly(env, at('2026-12-01T03:00:00Z'), wasm, () => undefined);
			const lines: string[] = [];
			await nightly(env, at('2026-12-02T03:00:00Z'), wasm, (l) => lines.push(l));
			expect(lines.map((l) => JSON.parse(l) as object)).toMatchObject([
				{ job: 'cleanup' },
				{ job: 'export', skipped: true },
				{ job: 'snapshot', skipped: true, month: '2026-12' }
			]);
		}
	);

	it(
		'takes a month’s snapshot on a later night when the 1st’s failed',
		{ timeout: 30_000 },
		async () => {
			await nightly(env, at('2026-12-03T03:00:00Z'), wasm, () => undefined);
			const manifest = await (await env.FILES.get('snapshots/manifest.json'))?.text();
			expect(manifest).toContain('"date": "2026-12-03"');
		}
	);

	it('publishes nothing from an empty log', async () => {
		for (const t of ['events', 'words', 'users']) await exec(env.DB, `DELETE FROM ${t}`);
		await nightly(env, at('2026-12-01T03:00:00Z'), wasm, () => undefined);
		expect((await env.FILES.list()).objects).toEqual([]);
	});

	it('runs every job though one fails, then fails itself', { timeout: 30_000 }, async () => {
		await env.FILES.put('snapshots/manifest.json', 'broken');
		const lines: string[] = [];
		await expect(
			nightly(env, at('2026-12-01T03:00:00Z'), wasm, (l) => lines.push(l))
		).rejects.toThrow('the nightly cron failed');
		expect(lines.map((l) => (JSON.parse(l) as { job: string }).job)).toEqual([
			'cleanup',
			'export',
			'snapshot'
		]);
		expect(await env.FILES.head('export/head.json')).not.toBeNull();
	});
});
