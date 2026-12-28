// The entries behind a phrase: the one a set phrase has of its own, the words an entry of several
// words is made of, and what one of those says the whole means.

import { MVS } from '@gege-mn/mongol-bichig';
import type { Definition, Phrase } from '../definitions.ts';
import { foldCyrillic } from '../search/fold.ts';
import { summary, type EntrySummary, type EntryWithGist } from '../ui/entry.ts';
import type { Word } from '../words.ts';
import { all } from './db.ts';
import { gists } from './definitions.ts';

/** An entry as a phrase shows it. */
export type PhraseEntry = Pick<Word, 'id' | 'bichig'>;

/**
 * The entries that set phrases have of their own, by the phrase as it is written: of several, an
 * ordinary word before a name and the oldest first. The entry the phrases stand under is not one.
 */
export async function entriesOfPhrases(
	db: D1Database,
	phrases: readonly string[],
	under: number
): Promise<Record<string, PhraseEntry>> {
	if (phrases.length === 0) return {};
	const rows = await all<PhraseEntry & { headword: string }>(
		db,
		`SELECT w.id, w.bichig, json_extract(w.doc, '$.cyrillic[0]') AS headword
			FROM json_each(?) AS asked
			CROSS JOIN search_keys AS k ON k.key = asked.value AND k.rank = 0
			CROSS JOIN words AS w ON w.id = k.word_id
			WHERE w.status <> 'rejected' AND w.id <> ?
			ORDER BY w.shelf <> 'words', w.id`,
		JSON.stringify([...new Set(phrases.map(foldCyrillic))]),
		under
	);
	// A key has neither spaces nor hyphens, so the headword itself says whether it is the phrase.
	const found = new Map<string, PhraseEntry>();
	for (const { id, bichig, headword } of rows) {
		const text = headword.toLowerCase();
		if (!found.has(text)) found.set(text, { id, bichig });
	}
	return Object.fromEntries(
		phrases.flatMap((text) => {
			const entry = found.get(text.toLowerCase());
			return entry ? [[text, entry]] : [];
		})
	);
}

/** What stands inside an entry of several words. */
export interface Inside {
	/** The words it is made of, in their order, as far as the dictionary has them. */
	parts: EntryWithGist[];
	/** What a word in it says the whole means, for an entry without a definition of its own. */
	said: { by: EntrySummary; phrase: Phrase } | null;
}

/** The most words of an entry that are looked for. */
const MOST = 8;
const FINAL_N = '\u1828';
const PUNCTUATION = /[\u1800-\u1805\u1807-\u1809]/gu;
/** The connector before a last letter, a or e. */
const HUNG = new RegExp(`${MVS}(?=.$)`, 'u');

/**
 * How the dictionary may write a word of a phrase as an entry: as it stands, then without its
 * endings, the last one first, and each with or without the final n that many words have in some
 * places only. A lone a or e after a connector is the word's own.
 */
export function stemsOf(bichig: string): string[] {
	const pieces = bichig.split(MVS);
	const stems = [bichig];
	for (let i = pieces.length - 1; i > 0; i--)
		if (!/^[\u1820\u1821]$/u.test(pieces[i])) stems.push(pieces.slice(0, i).join(MVS));
	const withOrWithoutN = (stem: string) => {
		if (!stem.endsWith(FINAL_N)) return [stem.replace(HUNG, '') + FINAL_N];
		const without = stem.slice(0, -1);
		return [without, without.replace(/(?=[\u1820\u1821]$)/u, MVS)];
	};
	return [...new Set(stems.flatMap((stem) => [stem, ...withOrWithoutN(stem)]))];
}

const SHORT = /[аэиоуөүяеёюыьй]$/u;
const FLEETING = /[аэоөиү][^аэиоуөүяеёюыьй]$/u;

/** How surely a form of an entry is a word as it is written: 3 the same, 0 not at all. */
export function likeness(form: string, word: string): number {
	if (form === word) return 3;
	if (form.length > 1 && word.startsWith(form)) return 2;
	// An ending may take the last vowel or sign (хана, ханын; морь, морины)…
	if (form.length > 2 && SHORT.test(form) && word.startsWith(form.slice(0, -1))) return 1;
	// …or the vowel before the last letter (утас, утсан).
	const short = form.length > 3 && FLEETING.test(form) && form.slice(0, -2) + form.slice(-1);
	return short && word.startsWith(short) ? 1 : 0;
}

/**
 * The words an entry is made of, each as an entry of its own: spelled in bichig as it is there,
 * but for its endings, and its Cyrillic too. A name is not taken apart.
 */
export async function insideOf(db: D1Database, word: Word, defined: boolean): Promise<Inside> {
	const spelled = word.bichig.replace(PUNCTUATION, '').split(' ');
	if (word.kind === 'name' || word.status === 'rejected' || spelled.length < 2)
		return { parts: [], said: null };
	const written = word.cyrillic[0].toLowerCase().match(/[\p{L}\p{N}-]+/gu) ?? [];
	const asked = spelled.slice(0, MOST).map((one, i) => ({
		stems: stemsOf(one),
		// Where both scripts have as many words, one stands for the other.
		as: written.length === spelled.length ? [written[i]] : written
	}));
	const rows = await all<{ doc: string }>(
		db,
		`SELECT doc FROM words
			WHERE bichig IN (SELECT value FROM json_each(?)) AND status <> 'rejected' AND id <> ?`,
		JSON.stringify([...new Set(asked.flatMap(({ stems }) => stems))]),
		word.id
	);
	const known = rows.map((r) => JSON.parse(r.doc) as Word);
	const like = asked.map(({ stems, as }) =>
		known.flatMap((w) => {
			const at = stems.indexOf(w.bichig);
			if (at < 0) return [];
			const forms = w.cyrillic.map((form) => form.toLowerCase());
			const alike = Math.max(...forms.flatMap((form) => as.map((one) => likeness(form, one))));
			return alike > 0 ? [{ w, at, alike }] : [];
		})
	);
	const gist = await gists(
		db,
		like.flat().map(({ w }) => w.id)
	);

	const order = ({ w, at, alike }: (typeof like)[number][number]) => [
		Number(w.kind === 'name'),
		Number(alike < 3),
		Number(!gist.has(w.id)),
		-alike,
		at,
		Number(w.status === 'unchecked'),
		w.id
	];
	for (const list of like)
		list.sort((a, b) => {
			const [x, y] = [order(a), order(b)];
			const i = x.findIndex((n, j) => n !== y[j]);
			return i < 0 ? 0 : x[i] - y[i];
		});
	const parts = new Map(like.flatMap((list) => list.slice(0, 1).map(({ w }) => [w.id, w])));
	return {
		parts: [...parts.values()].map((w) => {
			const text = gist.get(w.id);
			return text === undefined ? summary(w) : { ...summary(w), gist: text };
		}),
		said: defined
			? null
			: await saidBy(
					db,
					word.cyrillic[0],
					like.flat().map(({ w }) => w)
				)
	};
}

/** The first of these words that has the phrase among its own, and what it says it means. */
async function saidBy(db: D1Database, headword: string, words: readonly Word[]) {
	const rows = await all<{ word_id: number; doc: string }>(
		db,
		`SELECT word_id, doc FROM definitions
			WHERE word_id IN (SELECT value FROM json_each(?)) ORDER BY word_id, n`,
		JSON.stringify(words.map((w) => w.id))
	);
	const same = headword.toLowerCase();
	for (const w of words) {
		const phrase = rows
			.filter((r) => r.word_id === w.id)
			.flatMap((r) => (JSON.parse(r.doc) as Definition).senses)
			.flatMap((sense) => sense.phrases ?? [])
			.find(({ text, meaning }) => meaning !== undefined && text.toLowerCase() === same);
		if (phrase) return { by: summary(w), phrase };
	}
	return null;
}
