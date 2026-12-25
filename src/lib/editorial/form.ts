// The word form of the suggest, new and split pages, as the browser holds it and as a post
// carries it, shared by the page (for the live diff) and the server (which reads the post).

import { parseRoman, romanize } from '../bichig/roman.ts';
import { isWordly } from '../names.ts';
import { KINDS, MOST_POS, NAMES, POS, type Kind, type Names, type Pos } from '../words.ts';
import { keepUnshown, type Proposal } from './diff.ts';

export interface Spelling {
	bichig: string;
	roman: string;
}

export interface WordForm {
	bichig: string;
	roman: string;
	cyrillic: string[];
	/** Its abbreviations. Undefined when the form does not show them, as for `en` and `names`. */
	short?: string[];
	en?: string;
	kind: Kind;
	/** Its parts of speech, the main one first. */
	pos: Pos[];
	/** What it is the name of, its first kind; '' for a word that names nothing. */
	names?: Names | '';
	misspellings: Spelling[];
	unstableN: boolean;
}

/** What a failed post gives back, to fill the form again. */
export interface Posted {
	form: WordForm;
	evidence: string;
	comment: string;
}

export const emptyForm = (): WordForm => ({
	bichig: '',
	roman: '',
	cyrillic: [''],
	short: [],
	en: '',
	kind: 'word',
	pos: [],
	names: '',
	misspellings: [],
	unstableN: false
});

export const formOf = (p: Proposal): WordForm => ({
	bichig: p.bichig,
	roman: p.roman,
	cyrillic: [...p.cyrillic],
	short: [...(p.short ?? [])],
	en: p.en ?? '',
	kind: p.kind,
	pos: [...(p.pos ?? [])],
	names: p.names?.[0] ?? '',
	misspellings: (p.misspellings ?? []).map((m) => ({ ...m })),
	unstableN: p.unstableN === true
});

/** The name a part of speech posts under: `pos`, `pos2`, `pos3`. */
export const posField = (i: number) => (i === 0 ? 'pos' : `pos${i + 1}`);
export const POS_FIELDS = Array.from({ length: MOST_POS }, (_, i) => posField(i));

/** Typed text on one line, its words one space apart. */
export const oneLine = (text: string) => text.trim().replace(/\s+/gu, ' ');

const curled = (text: string) => text.replace(/'/g, '’');

/**
 * A Cyrillic spelling as the dictionary keeps it: in lower case, or a proper name as written, a
 * typed ' as ’. A comma has no space before it and one after.
 */
export function cleanCyrillic(text: string, proper = false): string {
	const spaced = oneLine(text.replace(/\s*,\s*/gu, ', '));
	return proper ? curled(spaced) : spaced.toLocaleLowerCase('mn');
}

/** An English name as the dictionary keeps it, a typed ' as ’. */
export const cleanEnglish = (text: string) => curled(oneLine(text));

/**
 * The kind of an entry, by what was picked and what else is said of it: what names a place or a
 * person is a name, and nothing else is; a word written as several is a phrase, and a phrase of
 * one word a word.
 */
export function kindOf(picked: Kind, cyrillic: readonly string[], names?: Names | ''): Kind {
	if (names && !isWordly(names)) return 'name';
	if (picked === 'name') return kindOf('word', cyrillic);
	const written = cyrillic.map(oneLine).filter((c) => c !== '');
	if (written.length === 0) return picked;
	if (picked === 'word' && written.every((c) => c.includes(' '))) return 'phrase';
	return picked === 'phrase' && !written.some((c) => /[ -]/.test(c)) ? 'word' : picked;
}

/**
 * The proposal the form makes, of the entry `base` or, without one, of a new word. Empty rows
 * are dropped, the Cyrillic of an ordinary word is lower-cased, misspellings are put in the
 * order the format keeps them, and a romanization that does not spell its bichig is replaced by
 * one that does; the checks judge the rest. What the form does not show stays as `base` has it.
 */
export function proposalFrom(form: WordForm, base: Proposal | null = null): Proposal {
	const spell = (s: Spelling): Spelling => {
		const typed = parseRoman(s.roman);
		const keeps = s.roman !== '' && typed.ok && typed.script === s.bichig;
		return { roman: keeps ? s.roman : (romanize(s.bichig) ?? s.roman), bichig: s.bichig };
	};
	const misspellings = form.misspellings
		.filter((m) => m.bichig !== '')
		.map(spell)
		.sort((a, b) => (a.bichig < b.bichig ? -1 : a.bichig > b.bichig ? 1 : 0));
	const main = spell({ bichig: form.bichig, roman: form.roman });
	const names = form.names ? [form.names] : form.names === undefined ? base?.names : undefined;
	const kind = kindOf(form.kind, form.cyrillic, names?.[0]);
	const pos = kind === 'name' || kind === 'proverb' ? [] : form.pos;
	const short = form.short?.map(oneLine).filter((s) => s !== '') ?? base?.short ?? [];
	const en = form.en === undefined ? base?.en : cleanEnglish(form.en);
	const proposal: Proposal = {
		lang: 'mn',
		bichig: main.bichig,
		roman: main.roman,
		cyrillic: form.cyrillic.map((c) => cleanCyrillic(c, kind === 'name')).filter((c) => c !== ''),
		...(short.length > 0 ? { short } : {}),
		...(en ? { en } : {}),
		kind,
		...(pos.length > 0 ? { pos: [...pos] } : {}),
		...(names ? { names } : {}),
		...(misspellings.length > 0 ? { misspellings } : {}),
		...(form.unstableN ? { unstableN: true as const } : {})
	};
	return base ? keepUnshown(proposal, base) : proposal;
}

export const isKind = (v: unknown): v is Kind =>
	typeof v === 'string' && (KINDS as readonly string[]).includes(v);
export const isPos = (v: unknown): v is Pos =>
	typeof v === 'string' && (POS as readonly string[]).includes(v);
export const isNames = (v: unknown): v is Names =>
	typeof v === 'string' && (NAMES as readonly string[]).includes(v);
