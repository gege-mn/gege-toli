/** The characters no file and no page source holds as themselves. */
const INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/g;

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

/** Text as it may stand in HTML, in an element or an attribute. */
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

const hex = (ch: string) => (ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');

/**
 * Text as HTML with its invisible characters as character references (`&#x180E;`): the
 * browser reads them back as the characters, so shaping and copying are as stored, while the
 * page's source shows where each one is.
 */
export const scriptHtml = (text: string) =>
	escapeHtml(text).replace(INVISIBLE, (ch) => `&#x${hex(ch)};`);

/**
 * A page with the invisible characters inside its scripts (the page's data, its JSON-LD) as
 * `\\uXXXX` escapes, which JavaScript and JSON read back as the characters; `escapePage` does
 * the rest of the page.
 */
export const escapeScripts = (html: string) =>
	html.replace(
		/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g,
		(_, open: string, body: string, close: string) =>
			open + body.replace(INVISIBLE, (ch) => `\\u${hex(ch)}`) + close
	);

/**
 * A whole page as it is sent: inside scripts as `escapeScripts` writes them, and everywhere else
 * (text a person typed, such as a comment or a query, an attribute, the title) as character
 * references, which HTML reads back as the characters in text and attributes alike. Styles are
 * left as they are: CSS does not read references.
 */
export const escapePage = (html: string) =>
	escapeScripts(html)
		.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/)
		.map((part, i) => (i % 2 === 1 ? part : part.replace(INVISIBLE, (ch) => `&#x${hex(ch)};`)))
		.join('');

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

/** The language tag of a piece of text by the script it is in: bichig, Cyrillic, or Latin. */
export const langOf = (text: string) =>
	/[\u1800-\u18AF]/.test(text) ? 'mn-Mong' : /[\u0400-\u04FF]/.test(text) ? 'mn-Cyrl' : 'und-Latn';

/**
 * Runs of up to three Mongolian digits in a column, wrapped to stand upright, as a short number
 * is read; a longer one stays on its side, which upright would make too long, and so does every
 * part of a dotted date, which reads as one. Digits join nothing, so wrapping them leaves the
 * words around them shaped as they were.
 */
export const uprightDigits = (html: string) =>
	html.replace(
		/(?<![\u1810-\u1819\u00B7])[\u1810-\u1819]{1,3}(?![\u1810-\u1819\u00B7])/g,
		'<span class="up">$&</span>'
	);
