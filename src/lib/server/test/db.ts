import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getPlatformProxy } from 'wrangler';

const root = join(import.meta.dirname, '../../../..');

/** Splits SQL into statements on semicolons outside strings, dropping `--` comments. */
export function splitSql(text: string): string[] {
	const out: string[] = [];
	let current = '';
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (ch === "'" || ch === '"') {
			const end = text.indexOf(ch, i + 1);
			if (end < 0) throw new Error('an unterminated string in SQL');
			current += text.slice(i, end + 1);
			i = end;
		} else if (ch === '-' && text[i + 1] === '-') {
			const end = text.indexOf('\n', i);
			i = end < 0 ? text.length : end - 1;
		} else if (ch === ';') {
			if (current.trim()) out.push(current.trim());
			current = '';
		} else {
			current += ch;
		}
	}
	if (current.trim()) out.push(current.trim());
	return out;
}

const migrations = readdirSync(join(root, 'migrations'))
	.filter((f) => f.endsWith('.sql'))
	.sort()
	.flatMap((f) => splitSql(readFileSync(join(root, 'migrations', f), 'utf8')));

/** A fresh in-memory D1 with every migration applied, and an empty in-memory R2 bucket. */
export async function freshDb(): Promise<{
	db: D1Database;
	files: R2Bucket;
	dispose: () => Promise<void>;
}> {
	process.env.WRANGLER_LOG ??= 'error';
	const proxy = await getPlatformProxy<Env>({
		configPath: join(root, 'wrangler.jsonc'),
		persist: false,
		remoteBindings: false,
		envFiles: []
	});
	const db = proxy.env.DB;
	await db.batch(migrations.map((sql) => db.prepare(sql)));
	return { db, files: proxy.env.FILES, dispose: () => proxy.dispose() };
}
