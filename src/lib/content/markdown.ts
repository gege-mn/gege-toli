// A small Markdown for the site's own long texts: headings, paragraphs, lists,
// block quotes, rules, fenced code, and inline code, links, **strong**, *em*.
// Nothing is passed through raw: every character of text is escaped, and a
// link whose target is not http(s), mailto or relative is rendered as its text.

export interface RenderOptions {
	/** Rewrites a relative link, for example to add the locale's prefix. */
	href?: (url: string) => string;
	/** Gives each heading of level 2 and 3 an id, so a table of contents can link to it. */
	ids?: boolean;
}

export interface Heading {
	level: number;
	id: string;
	/** The heading's text, without its Markdown. */
	text: string;
}

export interface Link {
	url: string;
	safe: boolean;
}

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const ALLOWED = new Set(['http', 'https', 'mailto']);

/** Whether a link target may be written into an href. */
export function isSafeUrl(url: string): boolean {
	// Browsers drop tabs and newlines inside a URL and trim spaces around it,
	// so `java\tscript:` would run: refuse any control character or space.
	const control = (c: string) => c <= ' ' || (c >= '\x7F' && c <= '\x9F');
	if (url === '' || [...url].some(control)) return false;
	if (url.startsWith('//') || url.includes('\\')) return false;
	const scheme = SCHEME.exec(url);
	if (scheme) return ALLOWED.has(scheme[1].toLowerCase());
	// A colon before the first / ? # would make the browser read a scheme.
	return !/^[^/?#]*:/.test(url);
}

const PUNCTUATION = /[!-/:-@[-`{-~]/;

interface Context {
	options: RenderOptions;
	links: Link[];
	headings: Heading[];
}

const plain = (text: string) =>
	text
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\\([!-/:-@[-`{-~])/g, '$1')
		.replace(/[*_`]/g, '')
		.trim();

// An id made of the heading's own words, in any script: `## Who decides` is `who-decides`.
function headingId(text: string, taken: readonly Heading[]): string {
	const base =
		text
			.toLowerCase()
			.replace(/[^\p{L}\p{N}]+/gu, '-')
			.replace(/^-+|-+$/g, '') || 'section';
	let id = base;
	for (let n = 2; taken.some((h) => h.id === id); n++) id = `${base}-${n}`;
	return id;
}

function linkHtml(label: string, url: string, ctx: Context, inLink: boolean): string {
	const safe = isSafeUrl(url);
	ctx.links.push({ url, safe });
	const text = inline(label, ctx, true);
	if (!safe || inLink) return text;
	const target = SCHEME.test(url) || !ctx.options.href ? url : ctx.options.href(url);
	return `<a href="${escapeHtml(target)}">${text}</a>`;
}

// The end of a link's target: the `)` that balances the `(` at `open`.
function closingParen(text: string, open: number): number {
	let depth = 0;
	for (let i = open; i < text.length; i++) {
		if (text[i] === '\\') i++;
		else if (text[i] === '(') depth++;
		else if (text[i] === ')' && --depth === 0) return i;
	}
	return -1;
}

function closingBracket(text: string, open: number): number {
	let depth = 0;
	for (let i = open; i < text.length; i++) {
		if (text[i] === '\\') i++;
		else if (text[i] === '`') {
			const end = text.indexOf('`', i + 1);
			if (end > 0) i = end;
		} else if (text[i] === '[') depth++;
		else if (text[i] === ']' && --depth === 0) return i;
	}
	return -1;
}

// Where the emphasis opened before `from` closes. A closing marker follows a
// non-space; emphasis of the other kind inside it is stepped over whole.
function emphasisEnd(text: string, from: number, marker: '*' | '**'): number {
	for (let i = from; i < text.length; i++) {
		if (text[i] === '\\') {
			i++;
			continue;
		}
		if (text[i] === '`') {
			const end = text.indexOf('`', i + 1);
			if (end > 0) i = end;
			continue;
		}
		if (text[i] !== '*') continue;
		let run = 1;
		while (text[i + run] === '*') run++;
		const closes = /\S/.test(text[i - 1] ?? ' ');
		const opens = /\S/.test(text[i + run] ?? ' ');
		if (marker === '*') {
			if (run >= 2 && /\S/.test(text[i + 2] ?? ' ')) {
				const strong = emphasisEnd(text, i + 2, '**');
				if (strong > 0) {
					i = strong + 1;
					continue;
				}
			}
			if (closes) return i;
		} else {
			if (run >= 2 && closes) return i;
			if (run === 1 && opens) {
				const em = emphasisEnd(text, i + 1, '*');
				if (em > 0) {
					i = em;
					continue;
				}
			}
		}
		i += run - 1;
	}
	return -1;
}

function inline(text: string, ctx: Context, inLink = false): string {
	let out = '';
	let i = 0;
	while (i < text.length) {
		const ch = text[i];
		if (ch === '\\' && PUNCTUATION.test(text[i + 1] ?? '')) {
			out += escapeHtml(text[i + 1]);
			i += 2;
			continue;
		}
		if (ch === '`') {
			let run = 1;
			while (text[i + run] === '`') run++;
			const fence = '`'.repeat(run);
			const end = text.indexOf(fence, i + run);
			if (end > 0) {
				const code = text.slice(i + run, end).replace(/^ (.*) $/s, '$1');
				out += `<code>${escapeHtml(code)}</code>`;
				i = end + run;
				continue;
			}
			out += escapeHtml(fence);
			i += run;
			continue;
		}
		if (ch === '<') {
			const auto = /^<((?:https?|mailto):[^\s<>]+)>/i.exec(text.slice(i));
			if (auto) {
				out += linkHtml(auto[1], auto[1], ctx, inLink);
				i += auto[0].length;
				continue;
			}
		}
		if (ch === '[') {
			const close = closingBracket(text, i);
			if (close > 0 && text[close + 1] === '(') {
				const end = closingParen(text, close + 1);
				if (end > 0) {
					const url = text
						.slice(close + 2, end)
						.trim()
						.replace(/^<(.*)>$/, '$1')
						.replace(/\\([!-/:-@[-`{-~])/g, '$1');
					out += linkHtml(text.slice(i + 1, close), url, ctx, inLink);
					i = end + 1;
					continue;
				}
			}
		}
		if (ch === '*') {
			const marker = text[i + 1] === '*' ? '**' : '*';
			const start = i + marker.length;
			if (text[start] && !/\s/.test(text[start])) {
				const end = emphasisEnd(text, start, marker);
				if (end > start) {
					const tag = marker === '**' ? 'strong' : 'em';
					out += `<${tag}>${inline(text.slice(start, end), ctx, inLink)}</${tag}>`;
					i = end + marker.length;
					continue;
				}
			}
			out += escapeHtml(marker);
			i += marker.length;
			continue;
		}
		out += escapeHtml(ch);
		i++;
	}
	return out;
}

const HEADING = /^(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const BULLET = /^ {0,3}[-*+][ \t]+(.*)$/;
const NUMBERED = /^ {0,3}(\d{1,9})[.)][ \t]+(.*)$/;
const QUOTE = /^ {0,3}>[ \t]?(.*)$/;

const startsBlock = (line: string) =>
	HEADING.test(line) ||
	FENCE.test(line) ||
	RULE.test(line) ||
	BULLET.test(line) ||
	NUMBERED.test(line) ||
	QUOTE.test(line);

const blank = (line: string | undefined) => line === undefined || line.trim() === '';

function blocks(lines: string[], ctx: Context): string[] {
	const out: string[] = [];
	let i = 0;
	while (i < lines.length) {
		const line = lines[i];
		if (blank(line)) {
			i++;
			continue;
		}

		const fence = FENCE.exec(line);
		if (fence) {
			const code: string[] = [];
			i++;
			while (i < lines.length && !lines[i].trimStart().startsWith(fence[1])) code.push(lines[i++]);
			i++;
			out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
			continue;
		}

		const heading = HEADING.exec(line);
		if (heading) {
			const level = heading[1].length;
			let attrs = '';
			if (ctx.options.ids && (level === 2 || level === 3)) {
				const text = plain(heading[2]);
				const id = headingId(text, ctx.headings);
				ctx.headings.push({ level, id, text });
				attrs = ` id="${escapeHtml(id)}"`;
			}
			out.push(`<h${level}${attrs}>${inline(heading[2], ctx)}</h${level}>`);
			i++;
			continue;
		}

		if (RULE.test(line)) {
			out.push('<hr>');
			i++;
			continue;
		}

		if (QUOTE.test(line)) {
			const inner: string[] = [];
			while (i < lines.length && !blank(lines[i])) {
				const quoted = QUOTE.exec(lines[i]);
				inner.push(quoted ? quoted[1] : lines[i]);
				i++;
			}
			out.push(`<blockquote>\n${blocks(inner, ctx).join('\n')}\n</blockquote>`);
			continue;
		}

		const ordered = NUMBERED.exec(line);
		if (ordered || BULLET.test(line)) {
			const pattern = ordered ? NUMBERED : BULLET;
			const items: string[][] = [];
			while (i < lines.length) {
				const item = pattern.exec(lines[i]);
				if (item) {
					items.push([item[ordered ? 2 : 1]]);
					i++;
				} else if (!blank(lines[i]) && !startsBlock(lines[i])) {
					items[items.length - 1].push(lines[i].trim());
					i++;
				} else if (blank(lines[i]) && pattern.test(lines[i + 1] ?? '')) {
					i++;
				} else break;
			}
			const tag = ordered ? 'ol' : 'ul';
			const start = ordered && ordered[1] !== '1' ? ` start="${Number(ordered[1])}"` : '';
			const lis = items.map((item) => `<li>${inline(item.join('\n'), ctx)}</li>`);
			out.push(`<${tag}${start}>\n${lis.join('\n')}\n</${tag}>`);
			continue;
		}

		const para: string[] = [];
		while (i < lines.length && !blank(lines[i]) && (para.length === 0 || !startsBlock(lines[i]))) {
			para.push(lines[i].trim());
			i++;
		}
		out.push(`<p>${inline(para.join('\n'), ctx)}</p>`);
	}
	return out;
}

function parse(markdown: string, options: RenderOptions) {
	const ctx: Context = { options, links: [], headings: [] };
	const html = blocks(markdown.replace(/\r\n?/g, '\n').split('\n'), ctx).join('\n');
	return { html, links: ctx.links, headings: ctx.headings };
}

export const renderMarkdown = (markdown: string, options: RenderOptions = {}) =>
	parse(markdown, options).html;

/** The text as HTML, and its headings of level 2 and 3 with the ids they were given. */
export function renderWithOutline(markdown: string, options: RenderOptions = {}) {
	const { html, headings } = parse(markdown, { ...options, ids: true });
	return { html, headings };
}

/** Every link target in a text, and whether it is rendered as a link. */
export const linksIn = (markdown: string) => parse(markdown, {}).links;
