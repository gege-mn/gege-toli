import { about } from './about.ts';
import { BICHIG } from './bichig.ts';
import { renderWithOutline, type Heading, type RenderOptions } from './markdown.ts';
import { policy } from './policy.ts';
import { privacy } from './privacy.ts';
import { reasonsMarkdown } from './reasons.ts';
import type { BichigPage } from './source.ts';
import { terms } from './terms.ts';
import type { Page, TextLocale } from './types.ts';

export { BICHIG_PAGES, type BichigPage } from './source.ts';
export { linksIn, type Heading } from './markdown.ts';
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

export interface RenderedPage extends Omit<Page, 'body'> {
	html: string;
	/** Its headings of level 2 and 3, each with the id it has in `html`. */
	headings: Heading[];
}

export function renderPage(
	name: PageName,
	locale: TextLocale,
	values: Record<string, string> = {},
	options: RenderOptions = {}
): RenderedPage {
	const { title, description, updated } = PAGES[name][locale];
	return {
		title,
		description,
		updated,
		...renderWithOutline(pageMarkdown(name, locale, values), options)
	};
}

/**
 * A page in bichig, for the bichig site: the draft of `bichig.ts` (not yet
 * reviewed), with its Cyrillic beside it for screen readers. Its title and
 * description stay Cyrillic, as the bichig site's titles are.
 */
export function renderBichig(
	name: BichigPage,
	values: Record<string, string> = {},
	options: RenderOptions = {}
): RenderedPage & { twin: string } {
	const cyrillic = renderPage(name, 'mn-MN', values, options);
	const body = BICHIG[name].body.replace(PLACEHOLDER, (_, key: string) => {
		if (key in values) return escapeMarkdown(values[key]);
		throw new Error(`${name} (mn-Mong) needs a value for {${key}}`);
	});
	const bichig = renderWithOutline(body, options);
	// The invisible characters as references, as every bichig string on a page is.
	const html = bichig.html.replace(
		/[\u180A-\u180F\u200B-\u200D\u202F]/g,
		(ch) => `&#x${ch.codePointAt(0)!.toString(16).toUpperCase()};`
	);
	return { ...cyrillic, ...bichig, html, twin: cyrillic.html };
}
