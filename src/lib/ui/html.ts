/** The characters no file and no page source holds as themselves. */
const INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/g;

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

const hex = (ch: string) => (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');

/**
 * Text as HTML with its invisible characters as character references (`&#x180E;`): the
 * browser reads them back as the characters, so shaping and copying are as stored, while the
 * page's source shows where each one is.
 */
export const scriptHtml = (text: string) =>
	text.replace(/[&<>"']/g, (ch) => ESCAPES[ch]).replace(INVISIBLE, (ch) => `&#x${hex(ch)};`);

/**
 * A page with the invisible characters inside its scripts (the page's data, its JSON-LD) as
 * `\\uXXXX` escapes, which JavaScript and JSON read back as the characters. Outside a script
 * they are references already (`scriptHtml`).
 */
export const escapeScripts = (html: string) =>
	html.replace(
		/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g,
		(_, open: string, body: string, close: string) =>
			open + body.replace(INVISIBLE, (ch) => `\\u${hex(ch)}`) + close
	);

/** One piece of text, or an invisible character named by its code. */
export type Piece = { text: string } | { code: string };

/** Text cut where each invisible character is, for showing them as codes. */
export function pieces(text: string): Piece[] {
	const out: Piece[] = [];
	let last = 0;
	for (const match of text.matchAll(INVISIBLE)) {
		const at = match.index;
		if (at > last) out.push({ text: text.slice(last, at) });
		out.push({ code: `\\u${hex(match[0])}` });
		last = at + match[0].length;
	}
	if (last < text.length) out.push({ text: text.slice(last) });
	return out;
}
