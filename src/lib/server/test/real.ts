import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatWord, shardOf, type Word } from '../../words.ts';
import { seed } from '../seed.ts';

const root = join(import.meta.dirname, '../../../..');
const dir = join(root, 'data/words');

/** Entries of the repository by number, read from `data/words`. */
export function realWords(ids: readonly number[]): Word[] {
	const wanted = new Set(ids);
	const out: Word[] = [];
	for (const file of readdirSync(dir)) {
		for (const line of readFileSync(join(dir, file), 'utf8').split('\n')) {
			const id = Number(/^\{"id":(\d+),/.exec(line)?.[1]);
			if (wanted.has(id)) out.push(JSON.parse(line) as Word);
		}
	}
	const missing = ids.filter((id) => !out.some((w) => w.id === id));
	if (missing.length > 0) throw new Error(`not in data/words: ${missing.join(', ')}`);
	return out;
}

/**
 * Seeds a migrated, empty database with these real entries and the real contributors, as the
 * seed seeds the whole repository: one import event an entry, in file order.
 */
export async function seedReal(db: D1Database, ids: readonly number[]) {
	const files = new Map<string, Word[]>();
	for (const w of realWords(ids))
		files.set(shardOf(w.bichig), [...(files.get(shardOf(w.bichig)) ?? []), w]);
	const text = new Map(
		[...files].map(([file, words]) => [
			file,
			words
				.sort((a, b) => (a.bichig < b.bichig ? -1 : a.bichig > b.bichig ? 1 : a.id - b.id))
				.map(formatWord)
				.join('\n') + '\n'
		])
	);
	const { statements } = await seed(
		text,
		readFileSync(join(root, 'data/contributors.jsonl'), 'utf8')
	);
	await db.batch(statements.map((sql) => db.prepare(sql)));
}

/** Empties the tables the pages read. */
export const clear = (db: D1Database) =>
	db.batch(
		['events', 'words', 'search_keys', 'search_text', 'users'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
