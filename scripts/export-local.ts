// Runs the nightly export against the local D1 and R2 (those of `pnpm run dev` and `db:reset`),
// then copies it out into export-local/ (gitignored) and checks it as `check:data` would.
//
//   pnpm run export:local               the nightly export
//   pnpm run export:local --snapshot    and the month's snapshot, into export-local/snapshots/
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { getPlatformProxy } from 'wrangler';
import { checkExport, readExport } from '../src/lib/server/export/check.ts';
import { CHANGES_NAME, SNAPSHOT_PREFIX } from '../src/lib/server/export/keys.ts';
import { runSnapshot } from '../src/lib/server/export/monthly.ts';
import { listAll } from '../src/lib/server/export/r2.ts';
import { runExport } from '../src/lib/server/export/run.ts';

const root = join(import.meta.dirname, '..');
const out = join(root, 'export-local');
const snapshot = process.argv.includes('--snapshot');

process.env.WRANGLER_LOG ??= 'error';
const proxy = await getPlatformProxy<Env>({
	configPath: join(root, 'wrangler.jsonc'),
	remoteBindings: false,
	envFiles: []
});
const env = proxy.env;
const mb = (n: number) => `${(n / 1048576).toFixed(1)} MiB`;

try {
	let started = performance.now();
	const result = await runExport(env);
	const took = ((performance.now() - started) / 1000).toFixed(1);
	console.log(
		result.skipped
			? `unchanged since the last export, at event ${result.event} (${took} s)`
			: `exported event ${result.event}: ${result.words} entries, ${result.contributors} contributors, ${result.events} events in ${result.files} files, ${mb(result.bytes)}, and ${result.definitions} changes to definitions (${took} s)`
	);

	const { files, head } = await readExport(env.FILES);
	rmSync(out, { recursive: true, force: true });
	for (const [name, text] of [...files, ['head.json', head ?? ''] as const]) {
		const path = name === CHANGES_NAME ? join(out, name) : join(out, 'data', name);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, text);
	}
	const problems = await checkExport(files, head);
	for (const p of problems.slice(0, 50)) console.error(p);
	console.log(problems.length === 0 ? `ok: ${out}/data` : `${problems.length} problems`);

	if (snapshot) {
		const wasmPath = createRequire(import.meta.url).resolve('sql.js/dist/sql-wasm-browser.wasm');
		const wasm = await WebAssembly.compile(readFileSync(wasmPath));
		started = performance.now();
		const r = await runSnapshot(env, { wasm });
		const s = ((performance.now() - started) / 1000).toFixed(1);
		console.log(`${r.skipped ? 'kept' : 'took'} the snapshot of ${r.snapshot.month} (${s} s)`);
		for (const key of (await listAll(env.FILES, SNAPSHOT_PREFIX)).keys()) {
			const bytes = new Uint8Array((await (await env.FILES.get(key))?.arrayBuffer()) ?? []);
			const path = join(out, key);
			mkdirSync(dirname(path), { recursive: true });
			writeFileSync(path, bytes);
			console.log(`  ${key} ${mb(bytes.byteLength)}`);
		}
	}
	if (problems.length > 0) process.exitCode = 1;
} finally {
	await proxy.dispose();
}
