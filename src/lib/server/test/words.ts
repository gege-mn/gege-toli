import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { toScript } from '../../bichig/roman.ts';
import type { Definition } from '../../definitions.ts';
import { kindOf } from '../../editorial/form.ts';
import { loadWords } from '../../search/test/words.ts';
import { formatWord, shardOf, type Word } from '../../words.ts';
import { insertRows } from '../db.ts';
import { DEFINITION_COLUMNS, definitionRows } from '../definitions.ts';
import {
	KEY_COLUMNS,
	keyRows,
	REVIEW_COLUMNS,
	reviewRows,
	TEXT_COLUMNS,
	textRow,
	WORD_COLUMNS,
	wordRow
} from '../entries.ts';
import { seed } from '../seed.ts';

/** The owner alone: more people join on the site, and the nightly sync brings them. */
const OWNER_LINE =
	readFileSync(join(import.meta.dirname, '../../../../data/contributors.jsonl'), 'utf8').split(
		'\n'
	)[0] + '\n';

/** A made-up entry, spelled as its romanization says, and of the kind that the rest of it makes it. */
export const madeUp = (id: number, roman: string, over: Partial<Word> = {}): Word => ({
	id,
	lang: 'mn',
	bichig: toScript(roman),
	roman,
	cyrillic: ['уул'],
	kind: kindOf('word', over.cyrillic ?? [], over.names?.[0]),
	status: 'unchecked',
	...over
});

/**
 * Real entries of data/: those numbered, and those with a Cyrillic spelling that `starts`.
 * Without their parts of speech, so that a test can give them some.
 */
export function realWords(ids: readonly number[], starts: readonly string[] = []): Word[] {
	const want = new Set(ids);
	const out = loadWords().filter(
		(w) => want.has(w.id) || w.cyrillic.some((c) => starts.some((s) => c.startsWith(s)))
	);
	const missing = ids.filter((id) => !out.some((w) => w.id === id));
	if (missing.length > 0) throw new Error(`not in data/words: ${missing.join(', ')}`);
	return out.map((w) => {
		const word = { ...w };
		delete word.pos;
		return word;
	});
}

/**
 * Seeds a migrated database with these real entries as the seed seeds the whole repository:
 * one import event an entry, in file order. With contributor 1 unless `people` is
 * false, for tests that bring their own.
 */
export async function seedReal(db: D1Database, ids: readonly number[], { people = true } = {}) {
	const files = new Map<string, string>();
	for (const w of realWords(ids)) {
		const file = shardOf(w.bichig);
		files.set(file, (files.get(file) ?? '') + formatWord(w) + '\n');
	}
	const { statements } = await seed(files, OWNER_LINE);
	const rows = people
		? statements
		: statements.filter((sql) => !sql.startsWith('INSERT INTO users'));
	await db.batch(rows.map((sql) => db.prepare(sql)));
}

/** Empties the tables the pages read. */
export const clear = (db: D1Database) =>
	db.batch(
		[
			'events',
			'words',
			'reviews',
			'search_keys',
			'search_text',
			'definitions',
			'definition_versions',
			'day_words',
			'users'
		].map((t) => db.prepare(`DELETE FROM ${t}`))
	);

// Each batch is atomic, the whole is not: fine for filling a test database.
async function batchInChunks(db: D1Database, statements: D1PreparedStatement[], size = 200) {
	for (let i = 0; i < statements.length; i += size) await db.batch(statements.slice(i, i + size));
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
		...insertRows(db, 'reviews', REVIEW_COLUMNS, words.flatMap(reviewRows)),
		...insertRows(db, 'search_keys', KEY_COLUMNS, words.flatMap(keyRows)),
		...insertRows(db, 'search_text', TEXT_COLUMNS, words.map(textRow))
	]);
}

/** Writes definitions under the entries they define. */
export const putDefinitions = (db: D1Database, definitions: readonly Definition[]) =>
	batchInChunks(
		db,
		insertRows(db, 'definitions', DEFINITION_COLUMNS, definitions.flatMap(definitionRows))
	);
