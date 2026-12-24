import { differs, widen, type Parts } from '#lib/ui/differ.ts';
import { scriptHtml } from '#lib/ui/html.ts';
import { columnsOf } from '#lib/ui/length.ts';

/** The variation selectors at the start of a text: they belong to the letter before them. */
const SELECTORS = /^[\u180B-\u180D\u180F]+/;
const LAST_LETTER = /[^\u180B-\u180D\u180F][\u180B-\u180D\u180F]*$/;

/** Where a spelling parts from another, no letter cut from the selector that shapes it. */
export function parted(spelling: string, other: string): Parts {
	if (spelling === other) return [spelling, '', ''];
	let [before, part, after] = widen(differs(spelling, other));
	const own = SELECTORS.exec(after)?.[0] ?? '';
	part += own;
	after = after.slice(own.length);
	if (SELECTORS.test(part)) {
		const letter = LAST_LETTER.exec(before)?.[0] ?? '';
		part = letter + part;
		before = before.slice(0, before.length - letter.length);
	}
	return [before, part, after];
}

const JOIN = '&#x200D;';

/** Letters are written joined; nothing joins across a space, a hyphen or a vowel separator. */
const joined = (before: string, after: string) =>
	/[\u1820-\u18AA][\u180B-\u180D\u180F]*$/.test(before) && /^[\u1820-\u18AA]/.test(after);

const drawn = (text: string) => scriptHtml(text.replaceAll('-', '\u1806'));

// Some browsers shape a coloured part apart from its word: a joiner on each side of the cut
// keeps the letters as they stand in it.
function inked(before: string, part: string, after: string): string {
	if (part === '') return drawn(before + after);
	const start = joined(before, part) ? JOIN : '';
	const end = joined(part, after) ? JOIN : '';
	return `${drawn(before)}${start}<span class="differs">${start}${drawn(part)}${end}</span>${end}${drawn(after)}`;
}

export interface Marked {
	/** Its columns, as HTML. */
	lines: string[];
	/** How long the longest runs, in em. */
	length: number;
}

/** A spelling in as many columns as given at most, the letters where it parts from `other` marked. */
export function marked(spelling: string, other: string, columns = 1): Marked {
	const { lines, length } = columnsOf(spelling, columns);
	const [before, part] = parted(spelling, other);
	const from = before.length;
	const to = from + part.length;
	let start = 0;
	return {
		length,
		lines: lines.map((line) => {
			const at = (n: number) => Math.min(Math.max(n - start, 0), line.length);
			const [a, b] = [at(from), at(to)];
			start += line.length + 1;
			return inked(line.slice(0, a), line.slice(a, b), line.slice(b));
		})
	};
}
