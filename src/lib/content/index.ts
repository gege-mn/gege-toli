import { about } from './about.ts';
import { renderWithOutline, type Heading, type RenderOptions } from './markdown.ts';
import { policy } from './policy.ts';
import { privacy } from './privacy.ts';
import { reasonsMarkdown } from './reasons.ts';
import { terms } from './terms.ts';
import type { Page, TextLocale } from './types.ts';

export { aboutBichig } from './about.ts';
export {
	escapeHtml,
	isSafeUrl,
	linksIn,
	renderMarkdown,
	renderWithOutline,
	type Heading
} from './markdown.ts';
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
