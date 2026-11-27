// Numbers and dates from data, written for the page's language: Mongolian
// digits on the bichig site (shown upright, `upright-number`), the language's
// own way elsewhere.

import { getLocale, isBichig, type Locale } from '#lib/shell/locale.ts';

const MONGOLIAN_ZERO = 0x1810;

const mongolianDigits = (text: string) =>
	text.replace(/\d/g, (d) => String.fromCodePoint(MONGOLIAN_ZERO + Number(d)));

export function formatNumber(n: number, locale: Locale = getLocale()): string {
	if (isBichig(locale)) return mongolianDigits(String(n));
	return new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'mn-MN').format(n);
}

/**
 * A day from an ISO 8601 time, in UTC: `2026.11.28` in bichig (as titem writes
 * dates in the script), `2026.11.28` in Cyrillic too, the way Mongolian forms
 * write them, and `28 November 2026` in English.
 */
export function formatDate(iso: string, locale: Locale = getLocale()): string {
	const at = new Date(iso);
	if (Number.isNaN(at.getTime())) return '';
	if (locale === 'en') {
		return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(at);
	}
	const day = at.toISOString().slice(0, 10).replaceAll('-', '.');
	return isBichig(locale) ? mongolianDigits(day) : day;
}
