import { renderPage, textLocale, type PageName, type RenderedPage } from '../content/index.ts';
import { localeOfPath, localize } from '../shell/locale.ts';
import { formatNumber } from '../ui/format.ts';
import { counts } from './entries.ts';

/** The words the dictionary holds: every entry but those rejected. */
export async function liveWords(db: D1Database): Promise<number> {
	const c = await counts(db);
	return c.total - c.rejected;
}

/**
 * One of the site's texts for the page at `pathname`: in English for `/en`, in Cyrillic
 * otherwise (the bichig site reads the Cyrillic), with its links kept in the page's language.
 */
export function loadText(
	name: PageName,
	pathname: string,
	values: { words?: number } = {}
): RenderedPage {
	const locale = localeOfPath(pathname);
	const text = textLocale(locale);
	const filled: Record<string, string> = {};
	if (values.words !== undefined) filled.words = formatNumber(values.words, text);
	return renderPage(name, text, filled, { href: (url) => localize(url, locale) });
}
