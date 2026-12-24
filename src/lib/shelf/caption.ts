import { hyphenated } from '#lib/ui/hyphen.ts';

/** A caption's size, and what is left free at its sides, in rem. */
const SIZE = 0.8125;
const FREE = 0.625;

/** How wide Commissioner sets a letter at its boldest here, in em. */
function letter(char: string): number {
	if (' ,’\u00AD'.includes(char)) return 0.24;
	if (char === '-') return 0.43;
	const small = char.toLowerCase();
	return ('жмфшщыю'.includes(small) ? 0.82 : 0.59) + (char === small ? 0 : 0.18);
}

const width = (text: string) => [...text.trim()].reduce((sum, char) => sum + letter(char), 0);

/**
 * How wide a column has to be, in rem, for the whole of its caption to stand under it in two
 * lines, known before any face has loaded.
 */
export function captionNeeds(caption: string): number {
	const parts = hyphenated(caption).split(/(?<=[ \-\u00AD])/u);
	let least = width(caption);
	for (let i = 1; i < parts.length; i++) {
		const first = parts
			.slice(0, i)
			.join('')
			.replace(/\u00AD$/, '-');
		const rest = parts.slice(i).join('');
		least = Math.min(least, Math.max(width(first), width(rest)));
	}
	return least * SIZE + FREE;
}
