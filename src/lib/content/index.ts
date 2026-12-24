import { escapePage } from '../ui/html.ts';
import { lengthOf } from '../ui/length.ts';
import { about } from './about.ts';
import { BICHIG } from './bichig.ts';
import { anchor, renderMarkdown, type RenderOptions } from './markdown.ts';
import { policy } from './policy.ts';
import { privacy } from './privacy.ts';
import { reasonsMarkdown } from './reasons.ts';
import type { BichigPage } from './source.ts';
import { terms } from './terms.ts';
import type { Page, TextLocale } from './types.ts';

export { BICHIG_PAGES, type BichigPage } from './source.ts';
export { linksIn } from './markdown.ts';
export { TEXT_LOCALES, type Page, type TextLocale } from './types.ts';

export const PAGES = { about, policy, terms, privacy } as const;
export type PageName = keyof typeof PAGES;
export const PAGE_NAMES = Object.keys(PAGES) as PageName[];

/** The text to show for an interface locale: the vertical mode reads the Cyrillic. */
export const textLocale = (locale: string): TextLocale => (locale === 'en' ? 'en' : 'mn-MN');

const PLACEHOLDER = /\{(\w+)\}/g;

/** The placeholders a text needs filled, such as `words`. */
export const placeholders = (markdown: string) =>
	[...new Set([...markdown.matchAll(PLACEHOLDER)].map((m) => m[1]))].sort();

const escapeMarkdown = (text: string) => text.replace(/[\\`*_[\]<>#!-]/g, '\\$&');

/**
 * A page's Markdown with its placeholders filled. The policy's `{reasons}` is
 * filled here; the others (`{words}`, the live count) come from the caller and
 * are inserted as plain text.
 */
export function pageMarkdown(
	name: PageName,
	locale: TextLocale,
	values: Record<string, string> = {}
): string {
	const own: Record<string, string> = { reasons: reasonsMarkdown(locale) };
	return PAGES[name][locale].body.replace(PLACEHOLDER, (_, key: string) => {
		if (key in own) return own[key];
		if (key in values) return escapeMarkdown(values[key]);
		throw new Error(`${name} (${locale}) needs a value for {${key}}`);
	});
}

export interface Section {
	/** Of its English heading, so that one address leads to it in every language. */
	id: string;
	title: string;
	/** Its title in Cyrillic, on the bichig site. */
	twin?: string;
	html: string;
}

export interface RenderedPage extends Omit<Page, 'body'> {
	/** What comes before the first section. */
	intro: string;
	sections: Section[];
}

/** A text's Markdown in parts: what comes before its first `## `, then each heading with what is under it. */
function partsOf(markdown: string) {
	const [intro, ...rest] = markdown.split(/^## /m);
	const sections = rest.map((part) => {
		const [title] = part.split('\n', 1);
		return { title: title.trim(), body: part.slice(title.length) };
	});
	return { intro, sections };
}

function renderParts(name: PageName, markdown: string, options: RenderOptions) {
	const { intro, sections } = partsOf(markdown);
	const ids = partsOf(PAGES[name].en.body).sections.map(({ title }) => anchor(title));
	return {
		intro: renderMarkdown(intro, options),
		sections: sections.map(({ title, body }, i) => ({
			id: ids[i],
			title,
			html: renderMarkdown(body, options)
		}))
	};
}

export function renderPage(
	name: PageName,
	locale: TextLocale,
	values: Record<string, string> = {},
	options: RenderOptions = {}
): RenderedPage {
	const { title, description, updated } = PAGES[name][locale];
	const markdown = pageMarkdown(name, locale, values);
	return { title, description, updated, ...renderParts(name, markdown, options) };
}

/** Each paragraph with how long it runs down, in em: what the height of its columns comes from (`Prose.svelte`). */
const measured = (html: string) =>
	html.replace(
		/<(p|li)>([^]*?)<\/\1>/g,
		(_, tag: string, inner: string) =>
			`<${tag} style="--long: ${Math.ceil(lengthOf(inner.replace(/<[^>]+>/g, '')))}">${inner}</${tag}>`
	);

/** The tags a text is built of: what stands between two of them is one run of words. */
const FRAME = /(<\/?(?:p|ul|ol|li|blockquote|a)\b[^>]*>)/;

/**
 * Bichig for the eye, and after each run of it its Cyrillic for a screen reader: paragraphs,
 * lists and links are there once, for both.
 */
function withTwin(bichig: string, cyrillic: string): string {
	const said = cyrillic.split(FRAME);
	return escapePage(measured(bichig))
		.split(FRAME)
		.map((run, i) =>
			i % 2 === 1 || run.trim() === '' || run === said[i]
				? run
				: `<span aria-hidden="true">${run}</span><span class="vh" lang="mn-Cyrl">${said[i]}</span>`
		)
		.join('');
}

/**
 * A page in bichig, for the bichig site: the draft of `bichig.ts` (not yet reviewed), with its
 * Cyrillic beside it for screen readers. Its title and description stay Cyrillic, as the bichig
 * site's titles are.
 */
export function renderBichig(
	name: BichigPage,
	values: Record<string, string> = {},
	options: RenderOptions = {}
): RenderedPage {
	const cyrillic = renderPage(name, 'mn-MN', values, options);
	const body = BICHIG[name].body.replace(PLACEHOLDER, (_, key: string) => {
		if (key in values) return escapeMarkdown(values[key]);
		throw new Error(`${name} (mn-Mong) needs a value for {${key}}`);
	});
	const bichig = renderParts(name, body, options);
	return {
		...cyrillic,
		intro: withTwin(bichig.intro, cyrillic.intro),
		sections: bichig.sections.map((section, i) => ({
			...section,
			twin: cyrillic.sections[i].title,
			html: withTwin(section.html, cyrillic.sections[i].html)
		}))
	};
}
