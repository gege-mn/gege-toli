import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Word } from '../../words.ts';
import { searchKeys, searchText } from '../keys.ts';
import { page, searchQuery, type SearchOptions, type SearchRow } from '../sql.ts';
import { standing, textNumber } from '../standing.ts';

const dir = join(import.meta.dirname, '../../../../data/words');

let cache: Word[] | undefined;

/** Every entry of the repository's data, in file order. */
export function loadWords(): Word[] {
	cache ??= readdirSync(dir)
		.sort()
		.flatMap((file) =>
			readFileSync(join(dir, file), 'utf8')
				.split('\n')
				.filter((line) => line !== '')
				.map((line) => JSON.parse(line) as Word)
		);
	return cache;
}

const migrations = join(import.meta.dirname, '../../../../migrations');
const schema = readdirSync(migrations)
	.filter((file) => file.endsWith('.sql'))
	.sort()
	.map((file) => readFileSync(join(migrations, file), 'utf8'))
	.join('\n');

export interface SearchDb {
	db: DatabaseSync;
	search: (q: string, options?: SearchOptions) => { rows: SearchRow[]; more: boolean };
}

/** A database holding `words` and their search keys. */
export function searchDb(words: readonly Word[]): SearchDb {
	const db = new DatabaseSync(':memory:');
	db.exec(schema);
	const word = db.prepare(
		'INSERT INTO words (id, doc, bichig, status, last_event, updated_at) VALUES (?, ?, ?, ?, 1, ?)'
	);
	const key = db.prepare(
		'INSERT INTO search_keys (key, word_id, rank, standing) VALUES (?, ?, ?, ?)'
	);
	const text = db.prepare('INSERT INTO search_text (rowid, text) VALUES (?, ?)');
	db.exec('BEGIN');
	for (const w of words) {
		word.run(w.id, JSON.stringify(w), w.bichig, w.status, '2026-11-27T00:00:00.000Z');
		for (const k of searchKeys(w)) key.run(k.key, w.id, k.rank, standing(w));
		text.run(textNumber(w), searchText(w));
	}
	db.exec('COMMIT');
	return {
		db,
		search: (q, options) => {
			const query = searchQuery(q, options);
			if (query === null) return { rows: [], more: false };
			const rows = db.prepare(query.sql).all(...query.params) as unknown as SearchRow[];
			return page(rows, query.limit);
		}
	};
}
