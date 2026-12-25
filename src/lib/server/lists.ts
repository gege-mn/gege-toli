// The pages that list a part of the dictionary: proper names by what they name, what is more than
// one word, abbreviations.

import { SETS, type WordSet } from '../sets.ts';
import { summary, type EntrySummary } from '../ui/entry.ts';
import { lies } from '../within.ts';
import type { Names, Word } from '../words.ts';
import { all, first, type Value } from './db.ts';

const ALPHABET = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

/** In the order of the Mongolian alphabet, where code points put ё, ө and ү last. */
export function byAlphabet(a: string, b: string): number {
	const [x, y] = [a.toLowerCase(), b.toLowerCase()];
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const d = ALPHABET.indexOf(x[i]) - ALPHABET.indexOf(y[i]);
		if (d !== 0) return d;
	}
	return x.length - y.length;
}

export const byHeadword = (a: Pick<Word, 'cyrillic'>, b: Pick<Word, 'cyrillic'>) =>
	byAlphabet(a.cyrillic[0], b.cyrillic[0]);

const words = async (db: D1Database, where: string, ...params: Value[]) =>
	(await all<{ doc: string }>(db, `SELECT doc FROM words WHERE ${where}`, ...params)).map(
		(r) => JSON.parse(r.doc) as Word
	);

const LIVE = "status <> 'rejected'";
// The index `words_named` holds the names of all but people, whom a list of a hundred thousand
// would bury: a query uses it only with these words in it.
const NAMED = "json_extract(doc, '$.names[0]') <> 'person'";
/** Another right spelling is on the page of the leading one, not in a list beside it. */
const LEADING = "json_extract(doc, '$.variantOf') IS NULL";

/** What is on the page of one kind of name. */
export interface Named {
	entry: EntrySummary;
	/** A country by its full name, when it has one: Бүгд Найрамдах Мьянмар Холбооны Улс. */
	official?: EntrySummary;
	/** The places it lies in as such a thing, by their headwords. */
	places?: string[];
	/** How many soums lie in an aimag, or districts in the capital. */
	holds?: number;
}

/** The live entries that name such a thing, by headword, without the other spellings of one. */
export async function named(db: D1Database, name: Names): Promise<Named[]> {
	const found = (
		await words(
			db,
			`${NAMED} AND ${LIVE} AND ${LEADING}
			AND EXISTS (SELECT 1 FROM json_each(doc, '$.names') WHERE value = ?)`,
			name
		)
	).sort(byHeadword);
	if (name === 'country') return countries(found);
	const [places, held] = await Promise.all([
		headwords(db, [...new Set(found.flatMap((w) => w.within?.[name] ?? []))]),
		name === 'aimag' || name === 'capital' ? holdings(db) : new Map<number, number>()
	]);
	return found.map((w) => {
		const where = (w.within?.[name] ?? []).map((id) => places.get(id) ?? '');
		const holds = held.get(w.id);
		return {
			entry: summary(w),
			...(where.length > 0 ? { places: where.sort(byAlphabet) } : {}),
			...(holds === undefined ? {} : { holds })
		};
	});
}

const headwords = async (db: D1Database, ids: readonly number[]) =>
	new Map(
		ids.length === 0
			? []
			: (
					await all<{ id: number; cyrillic: string }>(
						db,
						`SELECT id, json_extract(doc, '$.cyrillic[0]') AS cyrillic FROM words
						WHERE id IN (SELECT value FROM json_each(?))`,
						JSON.stringify(ids)
					)
				).map((r) => [r.id, r.cyrillic])
	);

/** How many soums and districts lie in each place that has them. */
async function holdings(db: D1Database): Promise<Map<number, number>> {
	const held = new Map<number, number>();
	const parts = await words(
		db,
		`${NAMED} AND ${LIVE} AND ${LEADING} AND (json_extract(doc, '$.within.soum') IS NOT NULL
			OR json_extract(doc, '$.within.district') IS NOT NULL)`
	);
	for (const { name, place } of parts.flatMap((w) => lies(w.within)))
		if (name === 'soum' || name === 'district') held.set(place, (held.get(place) ?? 0) + 1);
	return held;
}

const length = (w: Word) => w.cyrillic[0].split(' ').length;

/** Each country once, by its everyday name: the first numbered of its entries. */
function countries(entries: readonly Word[]): Named[] {
	const byCode = new Map<string, Word[]>();
	for (const w of entries) {
		const key = w.code ?? String(w.id);
		byCode.set(key, [...(byCode.get(key) ?? []), w]);
	}
	return [...byCode.values()]
		.map((names) => {
			const [everyday, ...rest] = names.sort((a, b) => a.id - b.id);
			const [full] = rest.sort((a, b) => length(b) - length(a));
			return {
				entry: summary(everyday),
				...(full && length(full) > length(everyday) ? { official: summary(full) } : {})
			};
		})
		.sort((a, b) => byHeadword(a.entry, b.entry));
}

/** How many of each kind of name its page lists. */
export async function nameCounts(db: D1Database): Promise<Partial<Record<Names, number>>> {
	const [sets, rows] = await Promise.all([
		setCounts(db),
		all<{ name: Names; n: number; people: number }>(
			db,
			`SELECT name.value AS name, SUM(shelf = 'people') AS people, COUNT(DISTINCT CASE
				WHEN name.value = 'country' THEN COALESCE(json_extract(doc, '$.code'), words.id) ELSE words.id END) AS n
			FROM words INDEXED BY words_named, json_each(doc, '$.names') AS name
			WHERE ${NAMED} AND ${LIVE} AND ${LEADING} GROUP BY name.value`
		)
	]);
	const counts = Object.fromEntries(rows.map(({ name, n }) => [name, n]));
	const person = sets.people - rows.reduce((sum, { people }) => sum + people, 0);
	return person > 0 ? { ...counts, person } : counts;
}

export interface Abbreviation {
	short: string;
	entry: EntrySummary;
}

/** Every abbreviation with the entry it is short for; one that several share, once for each. */
export const abbreviations = async (db: D1Database): Promise<Abbreviation[]> =>
	(await words(db, `json_extract(doc, '$.short') IS NOT NULL AND ${LIVE}`))
		.flatMap((w) => (w.short ?? []).map((short) => ({ short, entry: summary(w) })))
		.sort((a, b) => byAlphabet(a.short, b.short) || byHeadword(a.entry, b.entry));

/** The kinds of entry that have a page listing them: those that are more than one word. */
export const LISTED_KINDS = ['pair', 'idiom', 'proverb'] as const;
export type ListedKind = (typeof LISTED_KINDS)[number];

// As the index `words_kind` has them, which a query uses only with these words in it.
const KIND = "json_extract(doc, '$.kind')";
const OF_KINDS = `${KIND} IN ('pair', 'idiom', 'proverb') AND ${LIVE}`;

export interface KindPage {
	/** The letters they start with. */
	letters: string[];
	/** The letter the page is open at. */
	letter: string;
	entries: EntrySummary[];
}

/** Those of a kind that start with a letter, or with the first there is. */
export async function wordsOfKind(
	db: D1Database,
	kind: ListedKind,
	asked: string | null
): Promise<KindPage | null> {
	const letters = await initials(db, `${OF_KINDS} AND ${KIND} = ?2`, kind);
	const letter = asked ?? letters[0];
	if (!letters.includes(letter)) return null;
	const found = await words(db, `${OF_KINDS} AND ${KIND} = ? AND ${INITIAL} = ?`, kind, letter);
	return { letters, letter, entries: found.sort(byHeadword).map(summary) };
}

/** A person's name, with how many bear it. */
export type PersonalName = EntrySummary & { bearers?: number };

const personalName = (w: Word): PersonalName =>
	w.bearers === undefined ? summary(w) : { ...summary(w), bearers: w.bearers };

// The indexes `words_borne` and `words_initial` hold the rows of people's names, and a query uses
// them only with these words in it.
const PEOPLE = `json_extract(doc, '$.names[0]') = 'person' AND ${LIVE}`;
const INITIAL = "substr(json_extract(doc, '$.cyrillic[0]'), 1, 1)";

/** The names most people bear, the most borne first. */
export async function popularNames(db: D1Database, limit: number): Promise<PersonalName[]> {
	// Left to itself, SQLite sorts the whole shelf of people instead.
	const rows = await all<{ doc: string }>(
		db,
		`SELECT doc FROM words INDEXED BY words_borne WHERE ${PEOPLE} ORDER BY weight DESC, id LIMIT ?`,
		limit
	);
	return rows.map((r) => personalName(JSON.parse(r.doc) as Word));
}

/** The letters that entries start with, in the order of the alphabet, as they are written. */
const initials = async (db: D1Database, where: string, ...params: Value[]): Promise<string[]> =>
	(
		await all<{ letter: string }>(
			db,
			`SELECT value AS letter FROM json_each(?1)
			WHERE EXISTS (SELECT 1 FROM words WHERE ${where} AND ${INITIAL} = value) ORDER BY key`,
			JSON.stringify([...ALPHABET.toUpperCase(), ...ALPHABET]),
			...params
		)
	).map((r) => r.letter);

/** The letters that people's names start with. */
export const nameLetters = (db: D1Database): Promise<string[]> => initials(db, PEOPLE);

export interface NamesPage {
	names: PersonalName[];
	/** The `cursor` of the next page; null on the last. */
	next: number | null;
}

/** People's names with this first letter, the most borne first, on from the entry `cursor`. */
export async function namesFrom(
	db: D1Database,
	letter: string,
	cursor: number | null,
	limit: number
): Promise<NamesPage> {
	const names = `SELECT doc, weight, id FROM words WHERE ${PEOPLE} AND ${INITIAL} = ?1`;
	const order = 'ORDER BY weight DESC, id LIMIT ?2';
	const borne = '(SELECT weight FROM words WHERE id = ?3)';
	// Thousands of names have one bearer. The rest of the cursor's equals are read by number,
	// then those borne less, so that no page reads its way through the ones before it.
	const rows =
		cursor === null
			? await all<{ doc: string }>(db, `${names} ${order}`, letter, limit + 1)
			: await all<{ doc: string }>(
					db,
					`SELECT doc FROM (
						SELECT * FROM (${names} AND weight = ${borne} AND id > ?3 ${order})
						UNION ALL SELECT * FROM (${names} AND weight < ${borne} ${order})
					) ${order}`,
					letter,
					limit + 1,
					cursor
				);
	const page = rows.slice(0, limit).map((r) => personalName(JSON.parse(r.doc) as Word));
	return { names: page, next: rows.length > limit ? (page.at(-1)?.id ?? null) : null };
}

/** How many live entries each set has. */
export async function setCounts(db: D1Database): Promise<Record<WordSet, number>> {
	const rows = await all<{ shelf: WordSet; n: number }>(
		db,
		"SELECT shelf, COUNT(*) AS n FROM words WHERE status <> 'rejected' GROUP BY shelf"
	);
	const out = Object.fromEntries(SETS.map((s) => [s, 0])) as Record<WordSet, number>;
	for (const { shelf, n } of rows) out[shelf] = n;
	return out;
}

/** How many entries each part of the dictionary with a page of its own has. */
export type PartCounts = Record<'names' | 'abbreviations' | ListedKind, number>;

/** How many each list page has to show, and how many live entries each set has. */
export async function partCounts(
	db: D1Database
): Promise<{ sets: Record<WordSet, number>; parts: PartCounts }> {
	const [sets, kinds, short] = await Promise.all([
		setCounts(db),
		all<{ kind: ListedKind; n: number }>(
			db,
			`SELECT ${KIND} AS kind, COUNT(*) AS n FROM words WHERE ${OF_KINDS} GROUP BY ${KIND}`
		),
		first<{ n: number | null }>(
			db,
			`SELECT SUM(json_array_length(doc, '$.short')) AS n FROM words
			WHERE json_extract(doc, '$.short') IS NOT NULL AND ${LIVE}`
		)
	]);
	const parts: PartCounts = {
		names: SETS.reduce((sum, set) => sum + (set === 'words' ? 0 : sets[set]), 0),
		pair: 0,
		idiom: 0,
		proverb: 0,
		abbreviations: short?.n ?? 0
	};
	for (const { kind, n } of kinds) parts[kind] = n;
	return { sets, parts };
}
