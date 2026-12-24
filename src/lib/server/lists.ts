// The pages that list a part of the dictionary: countries, the aimags and their soums, the other
// places, the state's bodies, abbreviations and people's names.

import { SETS, type WordSet } from '../sets.ts';
import { summary, type EntrySummary } from '../ui/entry.ts';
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

const setOfWords = async (db: D1Database, set: WordSet) =>
	(await words(db, "shelf = ? AND status <> 'rejected'", set)).sort(byHeadword);

export interface Country {
	code: string;
	/** The country by its everyday name: Мьянмар. */
	entry: EntrySummary;
	/** By its full one, when it has one: Бүгд Найрамдах Мьянмар Холбооны Улс. */
	official: EntrySummary | null;
	en: string | null;
}

const length = (w: Word) => w.cyrillic[0].split(' ').length;

/** The countries, by their everyday names: the first numbered of a country's entries. */
export async function countries(db: D1Database): Promise<Country[]> {
	const byCode = new Map<string, Word[]>();
	for (const w of await setOfWords(db, 'places')) {
		if (w.code === undefined || w.variantOf !== undefined) continue;
		byCode.set(w.code, [...(byCode.get(w.code) ?? []), w]);
	}
	return [...byCode]
		.map(([code, names]) => {
			const [everyday, ...rest] = names.sort((a, b) => a.id - b.id);
			const [full] = rest.sort((a, b) => length(b) - length(a));
			return {
				code,
				entry: summary(everyday),
				official: full && length(full) > length(everyday) ? summary(full) : null,
				en: everyday.en ?? null
			};
		})
		.sort((a, b) => byHeadword(a.entry, b.entry));
}

export interface Aimag {
	entry: EntrySummary;
	/** Its soums, or the capital's districts. */
	inside: EntrySummary[];
}

/** The capital with its districts, then each aimag with its soums. */
export async function aimags(db: D1Database): Promise<Aimag[]> {
	const places = await setOfWords(db, 'places');
	const inside = new Map<number, Word[]>();
	for (const w of places) {
		if (!w.names?.some((n) => n === 'soum' || n === 'district')) continue;
		for (const id of w.within ?? []) inside.set(id, [...(inside.get(id) ?? []), w]);
	}
	const holds = (kind: Names) =>
		places
			.filter((w) => w.names?.includes(kind) && (kind === 'aimag' || inside.has(w.id)))
			.map((w) => ({ entry: summary(w), inside: (inside.get(w.id) ?? []).map(summary) }));
	return [...holds('capital'), ...holds('aimag')];
}

/** The kinds of place that are neither a country nor a part of Mongolia's administration. */
const OTHER = ['capital', 'city', 'region', 'mountain', 'river', 'lake', 'place'] as const;

export interface PlacesOfKind {
	kind: (typeof OTHER)[number];
	entries: EntrySummary[];
}

/** The other places by kind; one that is several things stands under each. */
export async function otherPlaces(db: D1Database): Promise<PlacesOfKind[]> {
	const places = await setOfWords(db, 'places');
	return OTHER.map((kind) => ({
		kind,
		entries: places.filter((w) => w.names?.includes(kind)).map(summary)
	})).filter(({ entries }) => entries.length > 0);
}

/** The bodies of the state. */
export const bodies = async (db: D1Database): Promise<EntrySummary[]> =>
	(await setOfWords(db, 'bodies')).map(summary);

export interface Abbreviation {
	short: string;
	entry: EntrySummary;
}

/** Every abbreviation with the entry it is short for; one that several share, once for each. */
export const abbreviations = async (db: D1Database): Promise<Abbreviation[]> =>
	(await words(db, "json_extract(doc, '$.short') IS NOT NULL AND status <> 'rejected'"))
		.flatMap((w) => (w.short ?? []).map((short) => ({ short, entry: summary(w) })))
		.sort((a, b) => byAlphabet(a.short, b.short) || byHeadword(a.entry, b.entry));

/** A person's name, with how many bear it. */
export type PersonalName = EntrySummary & { bearers?: number };

const personalName = (w: Word): PersonalName =>
	w.bearers === undefined ? summary(w) : { ...summary(w), bearers: w.bearers };

// The indexes `words_borne` and `words_initial` hold the rows of `shelf = 'people'`: a query uses
// them only with the set written out, not bound.
const PEOPLE = "shelf = 'people' AND status <> 'rejected'";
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

/** The letters that people's names start with, in the order of the alphabet. */
export const nameLetters = async (db: D1Database): Promise<string[]> =>
	(
		await all<{ letter: string }>(
			db,
			`SELECT value AS letter FROM json_each(?)
			WHERE EXISTS (SELECT 1 FROM words WHERE ${PEOPLE} AND ${INITIAL} = value) ORDER BY key`,
			JSON.stringify([...ALPHABET.toUpperCase()])
		)
	).map((r) => r.letter);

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

export interface PartCounts {
	names: number;
	/** Countries, however many names each has. */
	countries: number;
	/** Every other place. */
	places: number;
	bodies: number;
	abbreviations: number;
}

/** How many each list page has to show, and how many live entries each set has. */
export async function partCounts(
	db: D1Database
): Promise<{ sets: Record<WordSet, number>; parts: PartCounts }> {
	const [sets, places, short] = await Promise.all([
		setCounts(db),
		// `names` go in the order of `NAMES`, where a country comes before every other place.
		first<{ countries: number; others: number }>(
			db,
			`SELECT COUNT(DISTINCT json_extract(doc, '$.code')) AS countries,
				COUNT(*) FILTER (WHERE json_extract(doc, '$.names[0]') <> 'country') AS others
			FROM words WHERE shelf = 'places' AND status <> 'rejected'`
		),
		first<{ n: number | null }>(
			db,
			`SELECT SUM(json_array_length(doc, '$.short')) AS n FROM words
			WHERE json_extract(doc, '$.short') IS NOT NULL AND status <> 'rejected'`
		)
	]);
	return {
		sets,
		parts: {
			names: sets.people,
			countries: places?.countries ?? 0,
			places: places?.others ?? 0,
			bodies: sets.bodies,
			abbreviations: short?.n ?? 0
		}
	};
}
