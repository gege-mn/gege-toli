// Loads data/ into the local D1.
//
//   pnpm run db:seed             seed an empty, migrated local database
//   pnpm run db:reset            delete the local database, migrate it, seed it
//   node scripts/seed.ts --sql   only write the SQL to .wrangler/seed/
//
// For the production database, once, on an empty migrated one (created in APAC, see
// docs/architecture.md):
//   pnpm wrangler d1 migrations apply DB --remote
//   node scripts/seed.ts --remote
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { seed } from '../src/lib/server/seed.ts';

const root = join(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const remote = args.has('--remote');
const reset = args.has('--reset');
const sqlOnly = args.has('--sql');
if (reset && remote) {
	console.error('--reset is for the local database only');
	process.exit(1);
}

// Each file is executed by its own wrangler run; this keeps a run short and its memory small.
const FILE_BYTES = 8_000_000;
const outDir = join(root, '.wrangler/seed');
const where = remote ? '--remote' : '--local';
const wrangler = (...rest: string[]) =>
	execFileSync('pnpm', ['wrangler', ...rest], {
		cwd: root,
		stdio: ['ignore', 'ignore', 'inherit']
	});

const started = performance.now();
const elapsed = () => `${((performance.now() - started) / 1000).toFixed(1)} s`;

const dir = join(root, 'data/words');
const files = new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const result = await seed(files, readFileSync(join(root, 'data/contributors.jsonl'), 'utf8'));

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const chunks: string[][] = [];
let chunk: string[] = [];
let size = 0;
for (const s of result.statements) {
	if (size + s.length > FILE_BYTES && chunk.length > 0) {
		chunks.push(chunk);
		chunk = [];
		size = 0;
	}
	chunk.push(s);
	size += s.length + 1;
}
if (chunk.length > 0) chunks.push(chunk);
const paths = chunks.map((c, i) => {
	const path = join(outDir, `${String(i + 1).padStart(3, '0')}.sql`);
	writeFileSync(path, c.join('\n') + '\n');
	return path;
});
console.log(
	`${result.words} words, ${result.contributors} contributors, ${result.statements.length} statements in ${paths.length} files (${elapsed()})`
);
console.log(`head: event ${result.head.id}, ${result.head.hash}`);
if (sqlOnly) process.exit(0);

if (reset) {
	rmSync(join(root, '.wrangler/state/v3/d1'), { recursive: true, force: true });
	wrangler('d1', 'migrations', 'apply', 'DB', '--local');
	console.log(`migrated (${elapsed()})`);
}
for (const [i, path] of paths.entries()) {
	wrangler('d1', 'execute', 'DB', where, '--yes', '--file', path);
	console.log(`${i + 1}/${paths.length} (${elapsed()})`);
}
console.log(`seeded ${remote ? 'the remote' : 'the local'} database (${elapsed()})`);
