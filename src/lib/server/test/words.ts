import { searchText } from '../../search/keys.ts';
import { loadWords } from '../../search/test/words.ts';
import type { Word } from '../../words.ts';
import { batchInChunks, insertRows } from '../db.ts';
import { keyRows, WORD_COLUMNS, wordRow } from '../entries.ts';

export { loadWords };

/** Real entries of data/: those numbered, and those with a Cyrillic spelling that `starts`. */
export function realWords(ids: readonly number[], starts: readonly string[] = []): Word[] {
	const want = new Set(ids);
	return loadWords().filter(
		(w) => want.has(w.id) || w.cyrillic.some((c) => starts.some((s) => c.startsWith(s)))
	);
}

/** Writes entries and their search rows straight into the tables, without events. */
export async function putWords(
	db: D1Database,
	words: readonly Word[],
	at = '2026-11-27T00:00:00.000Z'
) {
	await batchInChunks(db, [
		...insertRows(
			db,
			'words',
			WORD_COLUMNS,
			words.map((w) => wordRow(w, 1, 1, at))
		),
		...insertRows(db, 'search_keys', ['key', 'word_id', 'rank'], words.flatMap(keyRows)),
		...insertRows(
			db,
			'search_text',
			['rowid', 'word_id', 'text'],
			words.map((w) => [w.id, w.id, searchText(w)])
		)
	]);
}
