import { fromScript, harmonyOf, RomanizationError, toScript } from '@gege-mn/mongol-bichig';

const NA = 0x1828;
const GA = 0x182d;

export type Parsed = { ok: true; script: string } | { ok: false; offset: number; char: string };

export function parseRoman(roman: string): Parsed {
	try {
		return { ok: true, script: toScript(roman) };
	} catch (e) {
		if (!(e instanceof RomanizationError)) throw e;
		return { ok: false, offset: e.offset, char: [...roman.slice(e.offset)][0] ?? '' };
	}
}

/**
 * The romanization of a script string, chosen by its vowel harmony, that
 * `toScript` turns back into exactly the same string; `null` when there is
 * none (a digit, a Todo letter, a space).
 */
export function romanize(script: string): string | null {
	if (script === '') return '';
	const harmony = harmonyOf(script);
	const cps = [...script];
	// fromScript writes NA GA as `ng`, which toScript reads as the ANG ligature.
	const parts: string[] = [];
	let from = 0;
	for (let i = 1; i < cps.length; i++) {
		if (cps[i - 1]?.codePointAt(0) === NA && cps[i]?.codePointAt(0) === GA) {
			parts.push(fromScript(cps.slice(from, i).join(''), harmony));
			from = i;
		}
	}
	parts.push(fromScript(cps.slice(from).join(''), harmony));
	const roman = parts.join('.');
	const back = parseRoman(roman);
	return back.ok && back.script === script ? roman : null;
}

/** Whether one code point has a romanization of its own. */
export const romanizable = (ch: string) => romanize(ch) !== null;

/** The letters and selectors a Latin keyboard does not have, for the on-screen helper. */
export const ROMAN_KEYS = ['γ', 'ǰ', 'č', 'š', 'ö', 'ü', '-', '1', '2', '3', '4'] as const;
export type RomanKey = (typeof ROMAN_KEYS)[number];

/** `text` with `insert` put over [start, end) in UTF-16 units, as an input's selection gives them. */
export function insertAt(text: string, start: number, end: number, insert: string) {
	const a = Math.max(0, Math.min(start, text.length));
	const b = Math.max(a, Math.min(end, text.length));
	return { text: text.slice(0, a) + insert + text.slice(b), caret: a + insert.length };
}
