// The word form of the suggest, new and split pages, as the browser holds it and as a post
// carries it, shared by the page (for the live diff) and the server (which reads the post).

import { parseRoman, romanize } from '../bichig/roman.ts';
import { KINDS, POS, type Kind, type Pos } from '../words.ts';
import type { Proposal } from './diff.ts';

export interface Spelling {
	bichig: string;
	roman: string;
}

export interface WordForm {
	bichig: string;
	roman: string;
	cyrillic: string[];
	kind: Kind;
	pos: Pos | '';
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
	kind: 'stem',
	pos: '',
	misspellings: [],
	unstableN: false
});

export const formOf = (p: Proposal): WordForm => ({
	bichig: p.bichig,
	roman: p.roman,
	cyrillic: [...p.cyrillic],
	kind: p.kind,
	pos: p.pos ?? '',
	misspellings: (p.misspellings ?? []).map((m) => ({ ...m })),
	unstableN: p.unstableN === true
});

/** A Cyrillic spelling as the dictionary keeps it: trimmed and lower case. */
export const cleanCyrillic = (text: string) => text.trim().toLocaleLowerCase('mn');

/**
 * The proposal the form makes. Empty rows are dropped, Cyrillic is lower-cased, misspellings are
 * put in the order the format keeps them, and a romanization that does not spell its bichig is
 * replaced by one that does; the checks judge the rest.
 */
export function proposalFrom(form: WordForm): Proposal {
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
	return {
		lang: 'mn',
		bichig: main.bichig,
		roman: main.roman,
		cyrillic: form.cyrillic.map(cleanCyrillic).filter((c) => c !== ''),
		kind: form.kind,
		...(form.pos !== '' ? { pos: form.pos } : {}),
		...(misspellings.length > 0 ? { misspellings } : {}),
		...(form.unstableN ? { unstableN: true as const } : {})
	};
}

export const isKind = (v: unknown): v is Kind =>
	typeof v === 'string' && (KINDS as readonly string[]).includes(v);
export const isPos = (v: unknown): v is Pos =>
	typeof v === 'string' && (POS as readonly string[]).includes(v);
