import {
	fromScript,
	harmonyOf,
	RomanizationError,
	toScript as lettersToScript
} from '@gege-mn/mongol-bichig';

const NA = 0x1828;
const GA = 0x182d;

/**
 * What the library's romanization leaves out and names, loanwords and phrases need, by how it is
 * written here: лх, foreign h, ж of loanwords, the foreign k that is not `kh`, the Ali Gali n,
 * the comma, and the space between words. A `.` keeps apart two letters that would read as one
 * (`l.h`), as it does in the library (`n.g`).
 */
const EXTRA: Record<string, string> = {
	lh: '\u1840',
	h: '\u183E',
	ž: '\u183F',
	ḳ: '\u183A',
	ñ: '\u188A',
	',': '\u1802',
	' ': ' '
};
const WRITTEN = new Map(Object.entries(EXTRA).map(([roman, script]) => [script, roman]));
const PIECES = /lh|(?<!k)h|[žḳñ, ]|(?:kh|(?!lh)[^hžḳñ, ])+/gu;

/** A romanization as script. Throws `RomanizationError` at the first letter it cannot read. */
export function toScript(roman: string): string {
	const text = roman.normalize('NFC');
	let out = '';
	let end = 0;
	for (const { 0: piece, index } of text.matchAll(PIECES)) {
		if (index !== end) break;
		end = index + piece.length;
		const extra = EXTRA[piece];
		if (extra !== undefined) {
			out += extra;
			continue;
		}
		try {
			out += lettersToScript(piece);
		} catch (e) {
			if (!(e instanceof RomanizationError)) throw e;
			throw new RomanizationError(e.message, text, index + e.offset);
		}
	}
	if (end < text.length) {
		throw new RomanizationError(`Unmapped character at offset ${end}`, text, end);
	}
	return out;
}

export type Parsed = { ok: true; script: string } | { ok: false; offset: number; char: string };

export function parseRoman(roman: string): Parsed {
	try {
		return { ok: true, script: toScript(roman) };
	} catch (e) {
		if (!(e instanceof RomanizationError)) throw e;
		return { ok: false, offset: e.offset, char: [...roman.slice(e.offset)][0] ?? '' };
	}
}

/** One word's romanization, its letters read by the word's own vowel harmony. */
function romanizeWord(word: string): string {
	const harmony = harmonyOf(word);
	// fromScript writes NA GA as `ng`, which toScript reads as the ANG ligature.
	const parts: string[] = [];
	let run = '';
	let last = 0;
	const flush = () => {
		if (run !== '') parts.push(fromScript(run, harmony));
		run = '';
	};
	let out = '';
	for (const ch of word) {
		const cp = ch.codePointAt(0) ?? 0;
		const extra = WRITTEN.get(ch);
		if (extra !== undefined) {
			flush();
			out += parts.splice(0).join('.');
			out += /[lk]$/.test(out) && extra.startsWith('h') ? `.${extra}` : extra;
		} else {
			if (last === NA && cp === GA) flush();
			run += ch;
		}
		last = cp;
	}
	flush();
	return out + parts.join('.');
}

/**
 * The romanization of a script string, chosen by each word's vowel harmony, that `toScript`
 * turns back into exactly the same string; `null` when there is none (a digit, a Todo letter).
 */
export function romanize(script: string): string | null {
	const roman = script.split(' ').map(romanizeWord).join(' ');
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
