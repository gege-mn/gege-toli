// Loads data/ and definitions/ into the local D1.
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
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { writeSeed, type Seeded } from '../src/lib/server/seed.ts';

const root = join(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const remote = args.has('--remote');
const reset = args.has('--reset');
const sqlOnly = args.has('--sql');
if (reset && remote) {
	console.error('--reset is for the local database only');
	process.exit(1);
}

const started = performance.now();
const say = (text: string) =>
	console.log(`${text} (${((performance.now() - started) / 1000).toFixed(1)} s)`);
const wrangler = (...rest: string[]) =>
	execFileSync('pnpm', ['wrangler', ...rest], {
		cwd: root,
		stdio: ['ignore', 'ignore', 'inherit']
	});

const read = (path: string) => readFileSync(join(root, path), 'utf8');
const readAny = (path: string) => (existsSync(join(root, path)) ? read(path) : undefined);
const sources = {
	words: new Map(readdirSync(join(root, 'data/words')).map((f) => [f, read(`data/words/${f}`)])),
	contributors: read('data/contributors.jsonl'),
	definitions: readAny('definitions/definitions.jsonl'),
	changes: readAny('definitions/changes.jsonl')
};

/** Writes the SQL to files, each executed by a wrangler run of its own, short and small. */
async function toFiles(): Promise<{ paths: string[]; seeded: Seeded }> {
	const FILE_BYTES = 8_000_000;
	const dir = join(root, '.wrangler/seed');
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(dir, { recursive: true });
	const paths: string[] = [];
	let sql: string[] = [];
	let size = 0;
	const flush = () => {
		const path = join(dir, `${String(paths.length + 1).padStart(3, '0')}.sql`);
		writeFileSync(path, sql.join('\n') + '\n');
		paths.push(path);
		sql = [];
		size = 0;
	};
	const seeded = await writeSeed(sources, (statement) => {
		if (size + statement.length > FILE_BYTES) flush();
		sql.push(statement);
		size += statement.length + 1;
	});
	flush();
	return { paths, seeded };
}

/**
 * Runs the SQL on the local database's own file, in one transaction: through wrangler the whole
 * dictionary takes many times as long.
 */
async function toLocalFile(): Promise<Seeded> {
	const dir = join(root, '.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
	const file =
		existsSync(dir) &&
		readdirSync(dir).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
	if (!file) throw new Error('no local database: run pnpm run db:reset');
	const db = new DatabaseSync(join(dir, file));
	db.exec('BEGIN');
	const seeded = await writeSeed(sources, (sql) => db.exec(sql));
	db.exec('COMMIT');
	db.close();
	return seeded;
}

const report = ({ words, contributors, definitions, head }: Seeded) => {
	say(`${words} words, ${definitions} definitions, ${contributors} contributors`);
	console.log(`head: event ${head.id}, ${head.hash}`);
};

if (sqlOnly || remote) {
	const { paths, seeded } = await toFiles();
	report(seeded);
	for (const [i, path] of remote ? paths.entries() : []) {
		wrangler('d1', 'execute', 'DB', '--remote', '--yes', '--file', path);
		say(`${i + 1}/${paths.length}`);
	}
	say(remote ? 'seeded the remote database' : `wrote ${paths.length} files to .wrangler/seed`);
} else {
	if (reset) {
		rmSync(join(root, '.wrangler/state/v3/d1'), { recursive: true, force: true });
		wrangler('d1', 'migrations', 'apply', 'DB', '--local');
		say('migrated');
	}
	report(await toLocalFile());
	say('seeded the local database');
}
