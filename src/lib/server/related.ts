// The entries a page shows around one: its word's other spellings, the words written like it in
// either script, and for a place where it lies and what lies in it.

import { foldCyrillic } from '../search/fold.ts';
import { summary, type EntrySummary, type EntryWithGist } from '../ui/entry.ts';
import type { Names, Word } from '../words.ts';
import { prepare, type Value } from './db.ts';
import { gists } from './definitions.ts';
import { CODE, VARIANT_OF, WITHIN } from './entries.ts';
import { byHeadword } from './lists.ts';

const MAX_ALIKE = 12;

/** The kinds of place that others are said to lie in. */
const HOLDS: readonly Names[] = ['country', 'capital', 'city', 'aimag', 'district'];

export interface Related {
	/** The other right spellings of its word: its leading spelling's entry and those tied to it. */
	variants: EntrySummary[];
	/** The other names of the same country. */
	sameCountry: EntrySummary[];
	/** For a place, those that lie in it, by Cyrillic. */
	inside: EntrySummary[];
	/** For a place, those it lies in. */
	places: EntrySummary[];
	/** Other words with the same headword: ordinary words first, then names, the most borne first. */
	alike: EntryWithGist[];
	/** Other words spelled the same in bichig, with another headword. */
	homographs: EntryWithGist[];
}

const headword = (w: Word) => w.cyrillic[0].toLowerCase();

const namesLast = (a: Word, b: Word) =>
	Number(a.names !== undefined) - Number(b.names !== undefined) ||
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
		['homographs', others('bichig = ?', word.bichig)]
	];
	if (word.code !== undefined)
		asked.push(['sameCountry', others(`${live} AND ${CODE} = ?`, word.code)]);
	if (word.within !== undefined)
		asked.push([
			'places',
			others('id IN (SELECT value FROM json_each(?))', JSON.stringify(word.within))
		]);
	if (word.names?.some((n) => HOLDS.includes(n)))
		asked.push(['inside', others(`${live} AND ${WITHIN}`, word.id)]);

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
	const described = (w: Word): EntryWithGist => {
		const text = gist.get(w.id);
		return text === undefined ? summary(w) : { ...summary(w), gist: text };
	};
	return {
		variants: variants.map(summary),
		sameCountry: found('sameCountry').map(summary),
		inside: found('inside').sort(byHeadword).map(summary),
		places: found('places').sort(byHeadword).map(summary),
		alike: alike.map(described),
		homographs: homographs.map(described)
	};
}
