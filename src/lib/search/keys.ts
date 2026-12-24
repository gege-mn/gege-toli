import { parseRoman } from '../bichig/roman.ts';
import type { Word } from '../words.ts';
import {
	capQuery,
	classify,
	ENGLISH,
	exactBichig,
	foldBichig,
	foldCyrillic,
	foldLoose,
	foldRoman,
	FOLDED,
	type Script
} from './fold.ts';
import { latinToCyrillic } from './latin.ts';

/** What a key of an entry is, best first; the index is its `rank`. A score has room for ten. */
export const RANKS = [
	'headword',
	'spelling',
	'short',
	'bichig',
	'roman',
	'en',
	'misspelling',
	'loose'
] as const;
export type Rank = (typeof RANKS)[number];
const RANK = Object.fromEntries(RANKS.map((r, i) => [r, i])) as Record<Rank, number>;

/** The most keys a query is looked up by. */
export const MAX_KEYS = 16;

export interface SearchKey {
	key: string;
	rank: number;
}

/** How a query key was made from the query. */
export type Via =
	| 'cyrillic'
	| 'loose'
	| 'bichig'
	| 'bichig-folded'
	| 'roman'
	| 'roman-folded'
	| 'english'
	| 'latin'
	| 'latin-loose';

export interface QueryKey {
	key: string;
	/** The best rank a match through this key can have: a loose key never matches better than loose. */
	rank: number;
	/** 0 for the query as typed; 1 for a folded key, whose matches come after every match of tier 0. */
	tier: 0 | 1;
	/** Which Latin reading the key comes from, 0 the likeliest; 0 for other keys. */
	alt: number;
	via: Via;
}

/** A key without the prefix that keeps its kind apart. */
export const bareKey = (key: string) =>
	key.startsWith(FOLDED) || key.startsWith(ENGLISH) ? key.slice(1) : key;

class Keys {
	readonly list: SearchKey[] = [];
	private readonly at = new Map<string, number>();

	add(key: string, rank: number) {
		if (bareKey(key) === '') return;
		const i = this.at.get(key);
		if (i === undefined) {
			this.at.set(key, this.list.length);
			this.list.push({ key, rank });
		} else if (rank < this.list[i].rank) this.list[i].rank = rank;
	}
}

type Misspelling = NonNullable<Word['misspellings']>[number];

/** Which part of an entry a key or a substring match comes from, as the entry writes it. */
export type Field =
	| { field: 'cyrillic' | 'short' | 'bichig' | 'roman' | 'en'; text: string }
	| { field: 'misspelling'; misspelling: Misspelling };

export type KeyedForm = SearchKey & { of: Field };

/** Every key of an entry with the part it comes from, in `searchKeys` order, repeats kept. */
export function keyedForms(word: Word): KeyedForm[] {
	const { cyrillic, short = [], bichig, roman, en, misspellings = [] } = word;
	const out: KeyedForm[] = [];
	const add = (key: string, rank: Rank, of: Field) => out.push({ key, rank: RANK[rank], of });
	cyrillic.forEach((text, i) =>
		add(foldCyrillic(text), i === 0 ? 'headword' : 'spelling', { field: 'cyrillic', text })
	);
	for (const text of short) add(foldCyrillic(text), 'short', { field: 'short', text });
	add(exactBichig(bichig), 'bichig', { field: 'bichig', text: bichig });
	add(FOLDED + foldBichig(bichig), 'bichig', { field: 'bichig', text: bichig });
	add(foldRoman(roman), 'roman', { field: 'roman', text: roman });
	if (en !== undefined) add(ENGLISH + foldRoman(en), 'en', { field: 'en', text: en });
	for (const misspelling of misspellings) {
		const of = { field: 'misspelling', misspelling } as const;
		add(exactBichig(misspelling.bichig), 'misspelling', of);
		add(FOLDED + foldBichig(misspelling.bichig), 'misspelling', of);
		add(foldRoman(misspelling.roman), 'misspelling', of);
	}
	for (const text of cyrillic) add(foldLoose(text), 'loose', { field: 'cyrillic', text });
	for (const text of short) add(foldLoose(text), 'loose', { field: 'short', text });
	return out;
}

/**
 * Every key an entry is found by, each once with its best rank. Folded bichig
 * keys carry the `FOLDED` prefix, so a query typed with a misspelling's exact
 * FVS and MVS finds the misspelling, not the word it folds to.
 */
export function searchKeys(word: Word): SearchKey[] {
	const keys = new Keys();
	for (const f of keyedForms(word)) keys.add(f.key, f.rank);
	return keys.list;
}

/** The folded forms a substring is looked for in, each with the part of the entry it comes from. */
export function textForms(word: Word): { text: string; of: Field }[] {
	const { cyrillic, short = [], bichig, roman, en, misspellings = [] } = word;
	const out: { text: string; of: Field }[] = [];
	const add = (of: Field, ...texts: string[]) => out.push(...texts.map((text) => ({ text, of })));
	for (const text of cyrillic)
		add({ field: 'cyrillic', text }, foldCyrillic(text), foldLoose(text));
	for (const text of short) add({ field: 'short', text }, foldCyrillic(text), foldLoose(text));
	add({ field: 'bichig', text: bichig }, foldBichig(bichig));
	add({ field: 'roman', text: roman }, foldRoman(roman));
	if (en !== undefined) add({ field: 'en', text: en }, foldRoman(en));
	for (const misspelling of misspellings) {
		add(
			{ field: 'misspelling', misspelling },
			foldBichig(misspelling.bichig),
			foldRoman(misspelling.roman)
		);
	}
	return out.filter(({ text }) => text !== '');
}

/** The entry's text for substring search: its folded forms, each once, by spaces. */
export const searchText = (word: Word) =>
	[...new Set(textForms(word).map(({ text }) => text))].join(' ');

/** A romanization as bichig, as typed; empty when it does not romanize. */
export const romanScript = (q: string) => {
	const parsed = parseRoman(q.toLowerCase().trim().replace(/\s+/gu, ' '));
	return parsed.ok ? exactBichig(parsed.script) : '';
};

export interface QueryPlan {
	script: Script | null;
	keys: QueryKey[];
	/** Folded forms of the query for substring search; FTS5 escaping is the SQL builder's. */
	texts: string[];
}

/** How a query is looked up: its script, the keys to match, the texts for substring search. */
export function planQuery(q: string): QueryPlan {
	const text = capQuery(q);
	const script = classify(text);
	const keys: QueryKey[] = [];
	const texts: string[] = [];
	const seen = new Set<string>();
	const add = (key: string, via: Via, rank: number, tier: 0 | 1 = 0, alt = 0) => {
		if (bareKey(key) === '' || seen.has(key) || keys.length >= MAX_KEYS) return;
		seen.add(key);
		keys.push({ key, rank, tier, alt, via });
	};
	const addText = (t: string) => {
		if (t !== '' && !texts.includes(t)) texts.push(t);
	};

	if (script === 'bichig') {
		const exact = exactBichig(text);
		add(exact, 'bichig', RANK.bichig);
		add(FOLDED + foldBichig(text), 'bichig-folded', RANK.bichig, 1);
		addText(foldBichig(text));
	} else if (script === 'cyrillic') {
		add(foldCyrillic(text), 'cyrillic', RANK.headword);
		add(foldLoose(text), 'loose', RANK.loose);
		addText(foldCyrillic(text));
		addText(foldLoose(text));
	} else if (script === 'latin') {
		const readings = latinToCyrillic(text);
		readings.forEach((c, alt) => add(foldCyrillic(c), 'latin', RANK.headword, 0, alt));
		add(romanScript(text), 'roman', RANK.roman);
		add(ENGLISH + foldRoman(text), 'english', RANK.en);
		readings.forEach((c, alt) => add(foldLoose(c), 'latin-loose', RANK.loose, 0, alt));
		add(foldRoman(text), 'roman-folded', RANK.roman, 1);
		for (const c of readings) addText(foldCyrillic(c));
		addText(foldRoman(text));
	}
	return { script, keys, texts };
}

/** The keys a query is matched by, with the best rank each can reach and how each was made. */
export const queryKeys = (q: string): QueryKey[] => planQuery(q).keys;
