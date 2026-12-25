// Reading along a shelf: the live entries of one set in the order of the script.

import { SETS, setOf, type WordSet } from '../sets.ts';
import type { Shelf, ShelfWord } from '../shelf.ts';
import type { Names, Word } from '../words.ts';
import { prepare } from './db.ts';

/** The most words one reading gives on a side. */
export const MAX_SHELF = 100;
/** How many stand on each side of the entry a page opens the shelf at. */
export const SIDE = 24;

/** The set an address names, or null. */
export const setNamed = (value: string | null): WordSet | null =>
	SETS.find((s) => s === value) ?? null;

export type Direction = 'before' | 'after';

interface Row extends Record<string, unknown> {
	id: number;
	bichig: string;
	cyrillic: string;
	names: string | null;
	shelf: WordSet;
	status: string;
}

const COLUMNS = `id, bichig, json_extract(doc, '$.cyrillic[0]') AS cyrillic,
	json_extract(doc, '$.names') AS names`;

/**
 * Up to `limit` words of a set on one side of an entry's place, nearest first; with no entry, from
 * the set's own start or end. The entry need not be on the shelf: its place is its spelling's.
 */
function beside(
	db: D1Database,
	set: WordSet,
	from: number | null,
	direction: Direction,
	limit: number
) {
	const [than, order] = direction === 'after' ? ['>', 'ASC'] : ['<', 'DESC'];
	const past =
		from === null ? '' : `AND (bichig, id) ${than} (SELECT bichig, id FROM words WHERE id = ?)`;
	return prepare(
		db,
		`SELECT ${COLUMNS} FROM words WHERE shelf = ? AND status <> 'rejected' ${past}
		ORDER BY bichig ${order}, id ${order} LIMIT ?`,
		from === null ? [set, limit] : [set, from, limit]
	);
}

const toShelfWord = (r: Row): ShelfWord => ({
	id: r.id,
	bichig: r.bichig,
	cyrillic: r.cyrillic,
	...(r.names === null ? {} : { names: JSON.parse(r.names) as Names[] })
});

/**
 * A set's shelf opened at an entry's place, with `before` words before it and `after` after. The
 * entry stands among them unless it is rejected or of another set. Null when there is no such entry.
 */
export async function shelfAt(
	db: D1Database,
	set: WordSet,
	id: number,
	before: number,
	after: number
): Promise<Shelf | null> {
	const [own, behind, ahead] = await db.batch<Row>([
		prepare(db, `SELECT ${COLUMNS}, shelf, status FROM words WHERE id = ?`, [id]),
		beside(db, set, id, 'before', before + 1),
		beside(db, set, id, 'after', after + 1)
	]);
	const entry = own.results[0];
	if (!entry) return null;
	const first = behind.results.slice(0, before).reverse();
	const stands = entry.shelf === set && entry.status !== 'rejected';
	return {
		set,
		words: [...first, ...(stands ? [entry] : []), ...ahead.results.slice(0, after)].map(
			toShelfWord
		),
		at: stands ? first.length : -1,
		before: behind.results.length > before,
		after: ahead.results.length > after
	};
}

/** An entry's shelf, opened at it. */
export async function shelfAround(
	db: D1Database,
	entry: Pick<Word, 'id' | 'kind' | 'names'>,
	before: number,
	after: number
): Promise<Shelf> {
	const shelf = await shelfAt(db, setOf(entry), entry.id, before, after);
	if (!shelf) throw new Error(`no entry ${entry.id}`);
	return shelf;
}

/**
 * The next `limit` words of a set after an entry's place, or before it; with no entry, from the
 * set's start (or its end). Always in the order of the script. Null when there is no such entry.
 */
export async function shelfFrom(
	db: D1Database,
	set: WordSet,
	cursor: number | null,
	direction: Direction,
	limit: number
): Promise<Shelf | null> {
	const back = direction === 'before';
	if (cursor === null) {
		const [{ results }] = await db.batch<Row>([beside(db, set, null, direction, limit + 1)]);
		const words = results.slice(0, limit).map(toShelfWord);
		const more = results.length > limit;
		return {
			set,
			words: back ? words.reverse() : words,
			at: -1,
			before: back && more,
			after: !back && more
		};
	}
	const shelf = await shelfAt(db, set, cursor, back ? limit : 0, back ? 0 : limit);
	if (!shelf || shelf.at === -1) return shelf;
	return {
		...shelf,
		words: shelf.words.filter((w) => w.id !== cursor),
		at: -1,
		before: shelf.before || !back,
		after: shelf.after || back
	};
}
