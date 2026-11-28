import {
	renderBichig,
	renderPage,
	textLocale,
	type PageName,
	type RenderedPage
} from '../content/index.ts';
import { isBichig, localeOfPath, localize } from '../shell/locale.ts';
import { formatCount } from '../shell/numbers.ts';
import { counts } from './entries.ts';

/** The words the dictionary holds: every entry but those rejected. The count every page shows. */
export async function liveWords(db: D1Database): Promise<number> {
	const c = await counts(db);
	return c.total - c.rejected;
}

export interface LoadedText extends RenderedPage {
	/** On the bichig site, the Cyrillic it was drafted from, for screen readers. */
	twin?: string;
}

/**
 * One of the site's texts for the page at `pathname`: in English for `/en`, in
 * Cyrillic for `/mn`, and in bichig (a draft, with its Cyrillic beside it) on
 * the bichig site, with its links kept in the page's language.
 */
export function loadText(
	name: PageName,
	pathname: string,
	values: { words?: number } = {}
): LoadedText {
	const locale = localeOfPath(pathname);
	const filled: Record<string, string> = {};
	if (values.words !== undefined) filled.words = formatCount(values.words);
	const options = { href: (url: string) => localize(url, locale) };
	if (isBichig(locale)) return renderBichig(name, filled, options);
	return renderPage(name, textLocale(locale), filled, options);
}
