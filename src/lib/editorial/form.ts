// The word form of the suggest, new and split pages, as the browser holds it and as a post
// carries it, shared by the page (for the live diff) and the server (which reads the post).

import { parseRoman, romanize } from '../bichig/roman.ts';
import { KINDS, NAMES, POS, type Kind, type Names, type Pos } from '../words.ts';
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
	pos: Pos | '';
	/** What it is the name of, its first kind; '' for an ordinary word. */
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
	kind: 'stem',
	pos: '',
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
	pos: p.pos ?? '',
	names: p.names?.[0] ?? '',
	misspellings: (p.misspellings ?? []).map((m) => ({ ...m })),
	unstableN: p.unstableN === true
});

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
	const short = form.short?.map(oneLine).filter((s) => s !== '') ?? base?.short ?? [];
	const en = form.en === undefined ? base?.en : cleanEnglish(form.en);
	const proposal: Proposal = {
		lang: 'mn',
		bichig: main.bichig,
		roman: main.roman,
		cyrillic: form.cyrillic.map((c) => cleanCyrillic(c, !!names)).filter((c) => c !== ''),
		...(short.length > 0 ? { short } : {}),
		...(en ? { en } : {}),
		kind: form.kind,
		...(form.pos !== '' ? { pos: form.pos } : {}),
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
