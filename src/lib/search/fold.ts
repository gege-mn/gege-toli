// Folding turns text into search keys. It runs on the server when an entry's
// keys are written and in the browser as the query is typed, so it has no
// dependencies beyond the romanization tables.

export type Script = 'bichig' | 'cyrillic' | 'latin';

/** The longest query that is folded, longer than any entry; anything past it is ignored. */
export const MAX_QUERY = 100;

/** Prefix of folded bichig keys, so that they never meet exact bichig keys. */
export const FOLDED = '~';
/** Prefix of English keys, so that they never meet a romanization. */
export const ENGLISH = '=';

const MONGOLIAN = /[\u1810-\u1819\u1820-\u18AA]/u;
const CYRILLIC_LETTER = /[Ѐ-ӿ]/u;
const LATIN_LETTER = /[a-zγčšǰēöü]/u;

// Latin letters that look like Cyrillic ones, for a Cyrillic word typed with
// a stray Latin letter from a mixed keyboard layout.
const HOMOGLYPHS: Record<string, string> = {
	a: 'а',
	b: 'в',
	c: 'с',
	e: 'е',
	h: 'н',
	k: 'к',
	m: 'м',
	o: 'о',
	p: 'р',
	t: 'т',
	x: 'х',
	y: 'у',
	ö: 'ө',
	ü: 'ү',
	ɵ: 'ө',
	ѳ: 'ө',
	ұ: 'ү'
};

const lower = (text: string) => text.normalize('NFC').toLowerCase();

/** The query as far as it is folded: at most `MAX_QUERY` characters. */
export const capQuery = (text: string) => [...text].slice(0, MAX_QUERY).join('');

/** Which script a query is written in, or `null` when it has no letters. */
export function classify(text: string): Script | null {
	const s = lower(text);
	if (MONGOLIAN.test(s)) return 'bichig';
	if (CYRILLIC_LETTER.test(s)) return 'cyrillic';
	if (LATIN_LETTER.test(s.normalize('NFD'))) return 'latin';
	return null;
}

/** Cyrillic as typed: lower case, only the letters of the alphabet. */
export function foldCyrillic(text: string): string {
	let out = '';
	for (const ch of lower(text)) {
		const c = HOMOGLYPHS[ch] ?? ch;
		if (/[а-яёөү]/u.test(c)) out += c;
	}
	return out;
}

/** Cyrillic loosely: ө→о, ү→у, й→и, and ъ and ь dropped. */
export const foldLoose = (text: string) =>
	foldCyrillic(text)
		.replace(/ө/gu, 'о')
		.replace(/ү/gu, 'у')
		.replace(/й/gu, 'и')
		.replace(/[ъь]/gu, '');

const ROMAN: [RegExp, string][] = [
	[/gh/gu, 'g'],
	[/ch/gu, 'c'],
	[/sh/gu, 's'],
	[/γ/gu, 'g'],
	[/q/gu, 'k'],
	[/v/gu, 'w']
];

/**
 * Latin folded, a romanization or an English name: γ→g, q→k, v→w, letters without their marks
 * (ǰ→j, č→c, š→s, ö→o, ü→u), the ASCII spellings gh, ch, sh read the same way, and FVS digits,
 * hyphens and everything else that is not a letter dropped.
 */
export function foldRoman(text: string): string {
	let s = lower(text).normalize('NFD').replace(/\p{M}/gu, '');
	for (const [from, to] of ROMAN) s = s.replace(from, to);
	return s.replace(/[^a-z]/gu, '');
}

const isLetter = (ch: string | undefined) => ch !== undefined && ch >= '\u1820' && ch <= '\u18AA';

/**
 * Bichig as typed, with the legacy suffix connector NNBSP read as MVS and a
 * space between two letters read as the MVS it most likely stands for.
 * Zero-width characters, punctuation and anything outside the Mongolian
 * block are dropped.
 */
export function exactBichig(text: string): string {
	const chars = [...text.normalize('NFC')];
	let out = '';
	chars.forEach((ch, i) => {
		if (ch === '\u202F' || (/\s/u.test(ch) && isLetter(chars[i - 1]) && isLetter(chars[i + 1]))) {
			out += '\u180E';
		} else if (/[\u180A-\u180F\u1810-\u1819\u1820-\u18AA]/u.test(ch)) out += ch;
	});
	return out;
}

/** Bichig without its variation selectors and connectors: FVS, MVS and NNBSP folded away. */
export const foldBichig = (text: string) => exactBichig(text).replace(/[\u180B-\u180F]/gu, '');
