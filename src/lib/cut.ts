/** The start of a text, about `max` characters of it, cut at a word's end. */
export function cut(text: string, max: number): string {
	if (text.length <= max) return text;
	const end = text.lastIndexOf(' ', max);
	return `${text.slice(0, end > 0 ? end : max).replace(/[^\p{L}\p{N}»”)]+$/u, '')}…`;
}
