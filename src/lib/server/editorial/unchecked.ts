// The entries nobody has checked yet, one after another, for an editor who confirms those that
// are right: the words in the order of the script, where those of one root come together; people's
// names, the most borne first; and all other names by number, as those of a kind were added
// together. An entry that may hold several words waits in a part of the queue of its own.

import type { Word } from '../../words.ts';
import { first, prepare } from '../db.ts';
import { dateOf, nowOf, type Options } from './common.ts';

export const UNCHECKED = ['words', 'people', 'names'] as const;
export type UncheckedSet = (typeof UNCHECKED)[number];

export const uncheckedSet = (value: string | null): UncheckedSet | null =>
	UNCHECKED.find((set) => set === value) ?? null;

const WAITS = "status = 'unchecked' AND needs_split = 0";
// The indexes `words_borne` and `words_named` hold these rows alone, and a query uses them only
// with these words in it.
const PERSON = "json_extract(doc, '$.names[0]') = 'person'";
const NAMED = "json_extract(doc, '$.names[0]') <> 'person'";

const WORDS = `SELECT id, doc FROM words WHERE shelf = 'words' AND ${WAITS}`;
const PEOPLE = `SELECT id, doc, weight FROM words INDEXED BY words_borne WHERE ${PERSON} AND ${WAITS}`;
const NAMES = `SELECT id, doc FROM words INDEXED BY words_named
	WHERE ${NAMED} AND shelf <> 'words' AND ${WAITS}`;
const PLACE = '(SELECT bichig, id FROM words WHERE id = ?2)';
const BORNE = '(SELECT weight FROM words WHERE id = ?2)';

/**
 * A set's first rows (`?1` of them), its rows on from the entry `?2`, itself among them, and those
 * back from it, the nearest first. Thousands of names have one bearer: an entry's equals are read
 * by number and the rest after them, so that no reading goes through the ones before it.
 */
const ROWS: Record<UncheckedSet, { start: string; on: string; back: string }> = {
	words: {
		start: `${WORDS} ORDER BY bichig, id LIMIT ?1`,
		on: `${WORDS} AND (bichig, id) >= ${PLACE} ORDER BY bichig, id LIMIT ?1`,
		back: `${WORDS} AND (bichig, id) < ${PLACE} ORDER BY bichig DESC, id DESC LIMIT ?1`
	},
	people: {
		start: `${PEOPLE} ORDER BY weight DESC, id LIMIT ?1`,
		on: `SELECT id, doc FROM (
			SELECT * FROM (${PEOPLE} AND weight = ${BORNE} AND id >= ?2 ORDER BY id LIMIT ?1)
			UNION ALL SELECT * FROM (${PEOPLE} AND weight < ${BORNE} ORDER BY weight DESC, id LIMIT ?1)
		) ORDER BY weight DESC, id LIMIT ?1`,
		back: `SELECT id, doc FROM (
			SELECT * FROM (${PEOPLE} AND weight = ${BORNE} AND id < ?2 ORDER BY id DESC LIMIT ?1)
			UNION ALL SELECT * FROM (${PEOPLE} AND weight > ${BORNE} ORDER BY weight, id DESC LIMIT ?1)
		) ORDER BY weight, id DESC LIMIT ?1`
	},
	names: {
		start: `${NAMES} ORDER BY id LIMIT ?1`,
		on: `${NAMES} AND id >= ?2 ORDER BY id LIMIT ?1`,
		back: `${NAMES} AND id < ?2 ORDER BY id DESC LIMIT ?1`
	}
};

export interface Unchecked {
	set: UncheckedSet;
	/** As many as asked for, in the set's order. */
	words: Pick<Word, 'id' | 'bichig' | 'cyrillic'>[];
	/** The one before them. */
	back: number | null;
}

type Row = { id: number; doc: string };

/**
 * The unchecked entries of a set, on from the entry `from` or, once that is seen to, from the one
 * after it. The entry says which set it is of; without one they start where `set` does.
 */
export async function uncheckedFrom(
	db: D1Database,
	{ from, set = 'words' }: { from: number | null; set?: UncheckedSet },
	limit: number
): Promise<Unchecked> {
	const asked =
		from === null
			? null
			: await first<{ shelf: string; person: number | null }>(
					db,
					`SELECT shelf, ${PERSON} AS person FROM words WHERE id = ?`,
					from
				);
	const of: UncheckedSet = !asked
		? set
		: asked.shelf === 'words'
			? 'words'
			: asked.person
				? 'people'
				: 'names';
	const { start, on, back } = ROWS[of];
	const [words, before] = asked
		? await db.batch<Row>([prepare(db, on, [limit, from]), prepare(db, back, [1, from])])
		: await db.batch<Row>([prepare(db, start, [limit])]);
	return {
		set: of,
		words: words.results.map((r) => {
			const { id, bichig, cyrillic } = JSON.parse(r.doc) as Word;
			return { id, bichig, cyrillic };
		}),
		back: before?.results[0]?.id ?? null
	};
}

/** The entry this editor confirmed last, to go on from. */
export const lastConfirmed = async (db: D1Database, editor: number): Promise<number | null> =>
	(
		await first<{ word_id: number }>(
			db,
			`SELECT word_id FROM events WHERE actor = ? AND type = 'word.confirm'
			ORDER BY id DESC LIMIT 1`,
			editor
		)
	)?.word_id ?? null;

/** How many entries this editor has checked today, by Ulaanbaatar's day. */
export const checkedToday = async (
	db: D1Database,
	editor: number,
	options: Options = {}
): Promise<number> =>
	(
		await first<{ n: number }>(
			db,
			'SELECT COUNT(*) AS n FROM reviews WHERE actor = ? AND date = ?',
			editor,
			dateOf(nowOf(options))
		)
	)?.n ?? 0;
