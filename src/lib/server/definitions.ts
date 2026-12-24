// The definitions of the entries, which stand in a table of their own as they do in the
// repository: `definitions/definitions.jsonl`, never part of an entry or its export.

import type { Definition } from '../definitions.ts';
import { senseOf } from '../search/sql.ts';
import { all, type Value } from './db.ts';

export const DEFINITION_COLUMNS = ['word_id', 'n', 'doc'] as const;

/** A definition's rows, in DEFINITION_COLUMNS order: one under each entry it defines. */
export function definitionRows({ words, ...definition }: Definition): Value[][] {
	const doc = JSON.stringify(definition);
	return words.map((id) => [id, definition.n, doc]);
}

/** How much of a first sense a list shows. */
export const GIST = 80;

/**
 * An entry's definitions in the order of the set. The table keeps each under every entry it
 * defines, so `words` names this entry alone.
 */
export async function definitionsOf(db: D1Database, wordId: number): Promise<Definition[]> {
	const rows = await all<{ doc: string }>(
		db,
		'SELECT doc FROM definitions WHERE word_id = ? ORDER BY n',
		wordId
	);
	return rows.map((r) => ({
		...(JSON.parse(r.doc) as Omit<Definition, 'words'>),
		words: [wordId]
	}));
}

/** The start of a text, about `max` characters of it, cut at a word's end. */
export function cut(text: string, max: number): string {
	if (text.length <= max) return text;
	const end = text.lastIndexOf(' ', max);
	return `${text.slice(0, end > 0 ? end : max).replace(/[^\p{L}\p{N}»”)]+$/u, '')}…`;
}

/** What each entry means in a line: its first sense with any text, by number. */
export async function gists(
	db: D1Database,
	ids: readonly number[],
	max = GIST
): Promise<Map<number, string>> {
	if (ids.length === 0) return new Map();
	const rows = await all<{ id: number; text: string | null }>(
		db,
		`SELECT ids.value AS id, ${senseOf('ids.value')} AS text FROM json_each(?) AS ids`,
		JSON.stringify(ids)
	);
	return new Map(rows.flatMap(({ id, text }) => (text === null ? [] : [[id, cut(text, max)]])));
}
