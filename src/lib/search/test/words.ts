import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Word } from '../../words.ts';
import { searchKeys, searchText } from '../keys.ts';
import { page, searchQuery, type SearchOptions, type SearchRow } from '../sql.ts';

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

// The search tables of docs/architecture.md, in an in-memory SQLite with FTS5.
const SCHEMA = `
CREATE TABLE words (
  id INTEGER PRIMARY KEY, doc TEXT NOT NULL, bichig TEXT NOT NULL, status TEXT NOT NULL,
  needs_split INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
  last_event INTEGER NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE search_keys (
  key TEXT NOT NULL, word_id INTEGER NOT NULL, rank INTEGER NOT NULL,
  PRIMARY KEY (key, word_id, rank)
) WITHOUT ROWID;
CREATE INDEX search_keys_word ON search_keys (word_id);
CREATE INDEX search_keys_short ON search_keys (key) WHERE length(key) <= 6;
CREATE VIRTUAL TABLE search_text USING fts5 (word_id UNINDEXED, text, tokenize = 'trigram');
`;

export interface SearchDb {
	db: DatabaseSync;
	search(q: string, options?: SearchOptions): { rows: SearchRow[]; more: boolean };
}

/** A database holding `words` and their search keys. */
export function searchDb(words: readonly Word[]): SearchDb {
	const db = new DatabaseSync(':memory:');
	db.exec(SCHEMA);
	const word = db.prepare(
		'INSERT INTO words (id, doc, bichig, status, last_event, updated_at) VALUES (?, ?, ?, ?, 1, ?)'
	);
	const key = db.prepare('INSERT INTO search_keys (key, word_id, rank) VALUES (?, ?, ?)');
	const text = db.prepare('INSERT INTO search_text (word_id, text) VALUES (?, ?)');
	db.exec('BEGIN');
	for (const w of words) {
		word.run(w.id, JSON.stringify(w), w.bichig, w.status, '2026-11-27T00:00:00.000Z');
		for (const k of searchKeys(w)) key.run(k.key, w.id, k.rank);
		text.run(w.id, searchText(w));
	}
	db.exec('COMMIT');
	return {
		db,
		search(q, options) {
			const query = searchQuery(q, options);
			if (query === null) return { rows: [], more: false };
			const rows = db.prepare(query.sql).all(...query.params) as unknown as SearchRow[];
			return page(rows, query.limit);
		}
	};
}
