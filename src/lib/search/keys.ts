import { isRomanizable, toScript } from '@gege-mn/mongol-bichig';
import type { Word } from '../words.ts';
import {
	capQuery,
	classify,
	exactBichig,
	foldBichig,
	foldCyrillic,
	foldLoose,
	foldRoman,
	FOLDED,
	type Script
} from './fold.ts';
import { latinToCyrillic } from './latin.ts';

/** What a key of an entry is, best first; the index is its `rank`. */
export const RANKS = ['headword', 'spelling', 'bichig', 'roman', 'misspelling', 'loose'] as const;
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

class Keys {
	readonly list: SearchKey[] = [];
	private readonly at = new Map<string, number>();

	add(key: string, rank: number) {
		if (key === '' || key === FOLDED) return;
		const i = this.at.get(key);
		if (i === undefined) {
			this.at.set(key, this.list.length);
			this.list.push({ key, rank });
		} else if (rank < this.list[i].rank) this.list[i].rank = rank;
	}
}

/** Which part of an entry a key or a substring match comes from. */
export type Field =
	| { field: 'cyrillic'; index: number }
	| { field: 'bichig' }
	| { field: 'roman' }
	| { field: 'misspelling'; index: number };

export type KeyedForm = SearchKey & { of: Field };

/** Every key of an entry with the part it comes from, in `searchKeys` order, repeats kept. */
export function keyedForms(word: Word): KeyedForm[] {
	const out: KeyedForm[] = [];
	word.cyrillic.forEach((c, index) =>
		out.push({
			key: foldCyrillic(c),
			rank: index === 0 ? RANK.headword : RANK.spelling,
			of: { field: 'cyrillic', index }
		})
	);
	out.push({ key: exactBichig(word.bichig), rank: RANK.bichig, of: { field: 'bichig' } });
	out.push({ key: FOLDED + foldBichig(word.bichig), rank: RANK.bichig, of: { field: 'bichig' } });
	out.push({ key: foldRoman(word.roman), rank: RANK.roman, of: { field: 'roman' } });
	(word.misspellings ?? []).forEach((m, index) => {
		const of = { field: 'misspelling', index } as const;
		out.push({ key: exactBichig(m.bichig), rank: RANK.misspelling, of });
		out.push({ key: FOLDED + foldBichig(m.bichig), rank: RANK.misspelling, of });
		out.push({ key: foldRoman(m.roman), rank: RANK.misspelling, of });
	});
	word.cyrillic.forEach((c, index) =>
		out.push({ key: foldLoose(c), rank: RANK.loose, of: { field: 'cyrillic', index } })
	);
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

/** The entry's text for substring search: its folded forms, each once, by spaces. */
export function searchText(word: Word): string {
	const forms = new Set<string>();
	for (const c of word.cyrillic) forms.add(foldCyrillic(c));
	for (const c of word.cyrillic) forms.add(foldLoose(c));
	forms.add(foldBichig(word.bichig));
	forms.add(foldRoman(word.roman));
	for (const m of word.misspellings ?? []) {
		forms.add(foldBichig(m.bichig));
		forms.add(foldRoman(m.roman));
	}
	forms.delete('');
	return [...forms].join(' ');
}

/** A romanization as bichig, as typed; empty when it does not romanize. */
export const romanScript = (q: string) => {
	const s = q.normalize('NFC').toLowerCase().replace(/\s+/gu, '');
	if (s === '' || !isRomanizable(s)) return '';
	try {
		return exactBichig(toScript(s));
	} catch {
		return '';
	}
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
		if (key === '' || key === FOLDED || seen.has(key) || keys.length >= MAX_KEYS) return;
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
		readings.forEach((c, alt) => add(foldLoose(c), 'latin-loose', RANK.loose, 0, alt));
		add(foldRoman(text), 'roman-folded', RANK.roman, 1);
		for (const c of readings) addText(foldCyrillic(c));
		addText(foldRoman(text));
	}
	return { script, keys, texts };
}

/** The keys a query is matched by, with the best rank each can reach and how each was made. */
export const queryKeys = (q: string): QueryKey[] => planQuery(q).keys;
