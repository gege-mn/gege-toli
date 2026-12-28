// The entries a page shows around one: its word's other spellings, the words written like it in
// either script, and for a place where it lies and what lies in it.

import { foldCyrillic } from '../search/fold.ts';
import { groupOf, NAMES } from '../names.ts';
import { summary, type EntrySummary, type LookAlike } from '../ui/entry.ts';
import { lies, placesOf } from '../within.ts';
import type { Names, Word } from '../words.ts';
import { prepare, type Value } from './db.ts';
import { gists } from './definitions.ts';
import { CODE, VARIANT_OF, WITHIN } from './entries.ts';
import { byHeadword } from './lists.ts';

const MAX_ALIKE = 12;

/** Whether other places may be said to lie in what the name names. */
const holds = (name: Names) => ['countries', 'places'].includes(groupOf(name));

export interface Related {
	/** The other right spellings of its word: its leading spelling's entry and those tied to it. */
	variants: EntrySummary[];
	/** The other names of the same country. */
	sameCountry: EntrySummary[];
	/** For a place, those that lie in it, by what they are there and then by Cyrillic. */
	inside: { name: Names; entries: EntrySummary[] }[];
	/** For a place, those it lies in, by what it is there. */
	places: Partial<Record<Names, EntrySummary[]>>;
	/** Other words with the same headword: ordinary words first, then names, the most borne first. */
	alike: LookAlike[];
	/** Other words spelled the same in bichig, with another headword. */
	homographs: LookAlike[];
}

const headword = (w: Word) => w.cyrillic[0].toLowerCase();

const namesLast = (a: Word, b: Word) =>
	Number(a.kind === 'name') - Number(b.kind === 'name') ||
	(b.bearers ?? 0) - (a.bearers ?? 0) ||
	a.id - b.id;

export async function relatedTo(db: D1Database, word: Word): Promise<Related> {
	const others = (where: string, ...params: Value[]) =>
		prepare(db, `SELECT doc FROM words WHERE id <> ? AND ${where}`, [word.id, ...params]);
	const lead = word.variantOf ?? word.id;
	const live = "status <> 'rejected'";
	const asked: [keyof Related, D1PreparedStatement][] = [
		['variants', others(`(id = ? OR ${VARIANT_OF} = ?)`, lead, lead)],
		[
			'alike',
			others(
				`${live} AND id IN (SELECT word_id FROM search_keys WHERE key = ? AND rank = 0)`,
				foldCyrillic(word.cyrillic[0])
			)
		],
		['homographs', others(`${live} AND bichig = ?`, word.bichig)]
	];
	if (word.code !== undefined)
		asked.push(['sameCountry', others(`${live} AND ${CODE} = ?`, word.code)]);
	if (word.within !== undefined)
		asked.push([
			'places',
			prepare(db, 'SELECT doc FROM words WHERE id IN (SELECT value FROM json_each(?))', [
				JSON.stringify(placesOf(word.within))
			])
		]);
	// An aimag may name a soum in it too, which only the entry itself says.
	if (word.names?.some(holds))
		asked.push([
			'inside',
			prepare(db, `SELECT doc FROM words WHERE ${live} AND ${WITHIN}`, [word.id])
		]);

	const answers = await db.batch<{ doc: string }>(asked.map(([, statement]) => statement));
	const found = (key: keyof Related) =>
		(answers[asked.findIndex(([k]) => k === key)]?.results ?? []).map(
			(r) => JSON.parse(r.doc) as Word
		);

	const variants = found('variants');
	// The same word spelled otherwise, or the right spelling of a rejected one, is not another word.
	const same = new Set([...variants.map((w) => w.id), word.replacedBy]);
	const alike = found('alike')
		.filter((w) => headword(w) === headword(word) && !same.has(w.id))
		.sort(namesLast)
		.slice(0, MAX_ALIKE);
	const homographs = found('homographs')
		.filter((w) => !alike.some((a) => a.id === w.id))
		.sort((a, b) => a.id - b.id);
	const gist = await gists(
		db,
		[...alike, ...homographs].map((w) => w.id)
	);
	const described = (w: Word): LookAlike => {
		const text = gist.get(w.id);
		return {
			...summary(w),
			...(w.pos !== undefined && { pos: w.pos }),
			...(text !== undefined && { gist: text })
		};
	};
	const holders = found('places').sort(byHeadword);
	const inside = found('inside').sort(byHeadword);
	const lie = (w: Word, name: Names, place: number) =>
		lies(w.within).some((l) => l.name === name && l.place === place);
	return {
		variants: variants.map(summary),
		sameCountry: found('sameCountry').map(summary),
		inside: NAMES.map((name) => ({
			name,
			entries: inside.filter((w) => lie(w, name, word.id)).map(summary)
		})).filter(({ entries }) => entries.length > 0),
		places: Object.fromEntries(
			(word.names ?? [])
				.map((name) => [name, holders.filter((h) => lie(word, name, h.id)).map(summary)] as const)
				.filter(([, entries]) => entries.length > 0)
		),
		alike: alike.map(described),
		homographs: homographs.map(described)
	};
}
