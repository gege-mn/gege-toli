import { m } from '#lib/paraglide/messages.js';
import { numbered } from '#lib/people.ts';
import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { DATA_LICENCE, siteOrigin } from '#lib/shell/site.ts';
import type { Word } from '#lib/words.ts';

/**
 * How to cite an entry. It is pasted into running text, so the bichig site gives it in Cyrillic.
 */
export function citation({ id, roman, cyrillic: [headword] }: Word): {
	text: string;
	lang: string;
} {
	const locale = isBichig() ? SPOKEN : getLocale();
	const english = locale === 'en';
	return {
		text: [
			`${m.word_citeAuthors({}, { locale })}.`,
			english ? `“${headword}”` : `«${headword}»`,
			`(${roman}).`,
			`${m.siteName({}, { locale })}, ${numbered(id)}.`,
			`${DATA_LICENCE.name}.`,
			`${siteOrigin()}/w/${id}`
		].join(' '),
		lang: english ? 'en' : 'mn-Cyrl'
	};
}
