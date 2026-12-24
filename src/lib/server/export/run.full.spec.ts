import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eventFile, EVENTS_PER_FILE } from '../../events/event';
import { freshDb } from '../test/db';
import { checkExport, readExport } from './check';
import { load, repositoryData } from './fixture.test-helper';
import { runSnapshot } from './monthly';
import { runExport } from './run';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());

/** Runs `fn`, sampling this process's memory: D1 and R2 run in workerd, outside it. */
async function measure<T>(fn: () => Promise<T>) {
	const base = process.memoryUsage();
	let peak = base;
	const sample = () => {
		const m = process.memoryUsage();
		if (m.rss > peak.rss) peak = m;
	};
	const timer = setInterval(sample, 20);
	const started = performance.now();
	try {
		const result = await fn();
		sample();
		const mb = (n: number) => `${(n / 1e6).toFixed(0)} MB`;
		return {
			result,
			report: `${((performance.now() - started) / 1000).toFixed(1)} s, peak RSS +${mb(peak.rss - base.rss)} (heap ${mb(peak.heapUsed)}, buffers ${mb(peak.arrayBuffers)})`
		};
	} finally {
		clearInterval(timer);
	}
}

describe('the whole of data/', () => {
	it('seeded and exported, comes back byte for byte', { timeout: 300_000 }, async () => {
		const { words, contributors } = repositoryData();
		await load(db, words, contributors);

		const { result, report } = await measure(() => runExport({ DB: db, FILES: files }));
		console.log(`export of ${result.words} entries, ${result.events} events: ${report}`);
		const out = await readExport(files);
		for (const [name, text] of words)
			expect(out.files.get(`words/${name}`) === text, name).toBe(true);
		expect(out.files.get('contributors.jsonl')).toBe(contributors);
		const logs = Math.ceil(result.events / EVENTS_PER_FILE);
		expect([...out.files.keys()].filter((name) => name.startsWith('events/'))).toEqual(
			Array.from({ length: logs }, (_, i) => `events/${eventFile(i * EVENTS_PER_FILE + 1)}`)
		);
		expect(await checkExport(out.files, out.head)).toEqual([]);
		expect((await runExport({ DB: db, FILES: files })).skipped).toBe(true);

		const wasm = await WebAssembly.compile(
			readFileSync(createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm'))
		);
		const snap = await measure(() =>
			runSnapshot({ DB: db, FILES: files }, { wasm, now: () => new Date('2026-12-01T03:00:00Z') })
		);
		const sizes = snap.result.snapshot.files.map(
			(f) => `${f.name} ${(f.bytes / 1e6).toFixed(1)} MB`
		);
		console.log(`snapshot: ${snap.report}; ${sizes.join(', ')}`);
		expect(snap.result.snapshot.files).toHaveLength(4);
	});
});
