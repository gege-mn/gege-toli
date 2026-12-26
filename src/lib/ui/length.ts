import LENGTHS from './lengths.json' with { type: 'json' };

// How long bichig runs down its column, in em, known from its letters alone, so that a word is
// set at its size in the first paint and never changes it. The lengths are those of Bulga, worked
// out by scripts/letter-lengths.ts; a word is within a tenth of its drawn length nineteen times
// in twenty.

const VOWELS = '\u1820\u1821\u1822\u1823\u1824\u1825\u1826\u1827';
const isLetter = (char: string) => char >= '\u1820' && char <= '\u18AA';
const isSelector = (char: string | undefined) => /[\u180B-\u180D\u180F]/.test(char ?? '');
/** Ö and ü, which have a tooth more in the first syllable. */
const isFront = (char: string) => char === '\u1825' || char === '\u1826';
/** A letter the table lacks. */
const OTHERWISE = 0.55;

/**
 * Each letter of a text by its code and its place: alone (`a`), last (`f`), first (`i`) or
 * between (`m`), the last two by what follows them, a vowel or a consonant, since a letter is
 * drawn otherwise before each; then the selector on it, if any. Ö and ü of a first syllable are
 * marked (`1`). A mark, a hyphen or a space is its code alone.
 */
export function placesOf(text: string): string[] {
	const chars: { char: string; selector: string }[] = [];
	for (const char of text) {
		const last = chars.at(-1);
		if (last && isSelector(char)) last.selector = String((char.codePointAt(0) ?? 0) - 0x180a);
		else chars.push({ char, selector: '' });
	}
	let first = true;
	return chars.map(({ char, selector }, i) => {
		let code = (char.codePointAt(0) ?? 0).toString(16);
		if (!isLetter(char)) {
			first = true;
			return char === '-' ? '1806' : code;
		}
		if (first && isFront(char)) code += '1';
		if (VOWELS.includes(char)) first = false;
		const before = isLetter(chars[i - 1]?.char ?? '');
		const next = chars[i + 1]?.char ?? '';
		if (!isLetter(next)) return code + (before ? 'f' : 'a') + selector;
		return code + (before ? 'm' : 'i') + (VOWELS.includes(next) ? 'v' : 'c') + selector;
	});
}

const lengths: Record<string, number | undefined> = LENGTHS;
/** A letter's length; one the table has not with its selector is taken without it. */
const lengthAt = (place: string) =>
	lengths[place] ?? lengths[place.replace(/\d$/, '')] ?? OTHERWISE;

/** How long a spelling runs, in em. */
export const lengthOf = (text: string): number =>
	Math.max(
		0.9,
		placesOf(text).reduce((sum, place) => sum + lengthAt(place), 0)
	);

/** How long the longest word of a text runs, in em: no column of it can be shorter. */
export const longestWord = (text: string): number => Math.max(...text.split(/\s+/).map(lengthOf));

/** A phrase as the columns it is set in, and how long the longest runs, in em. */
export interface Columns {
	lines: string[];
	length: number;
}

/**
 * A phrase in as many columns as given at most, the words shared out so that the longest column
 * is as short as it can be.
 */
export function columnsOf(text: string, most: number, long = lengthOf): Columns {
	const words = text.split(' ');
	const whole = (part: readonly string[]) => long(part.join(' '));
	let best: Columns = { lines: [text], length: whole(words) };
	const share = (from: number, left: number, lines: string[], longest: number) => {
		if (longest >= best.length) return;
		if (from === words.length) {
			best = { lines, length: longest };
			return;
		}
		if (left === 0) return;
		for (let to = from + 1; to <= words.length; to++) {
			const line = words.slice(from, to);
			share(to, left - 1, [...lines, line.join(' ')], Math.max(longest, whole(line)));
		}
	};
	if (words.length > 1) share(0, Math.min(most, words.length), [], 0);
	return best;
}

/**
 * How far the columns of a text have to run, in em, for it to stand in no more of them than it
 * does where one may run `far`: a box round text that wraps is as long as the text could have
 * been, so a box that is to end where its columns end is given this length.
 */
export function evenLength(text: string, far: number): number {
	const words = text.split(' ').map(lengthOf);
	const space = lengthAt('20');
	const columns = (room: number) => {
		let count = 1;
		let run = 0;
		for (const word of words) {
			if (run > 0 && run + space + word > room) {
				count++;
				run = word;
			} else run += (run > 0 ? space : 0) + word;
		}
		return count;
	};
	const most = columns(far);
	let short = Math.max(...words);
	let long = Math.max(short, far);
	if (columns(short) <= most) return short;
	while (long - short > 0.05) {
		const middle = (short + long) / 2;
		if (columns(middle) <= most) long = middle;
		else short = middle;
	}
	return long;
}
