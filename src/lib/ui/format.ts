// Numbers, dates and sizes as each language writes them. The bichig site
// writes Mongolian digits, as its interface text does, and gives screen
// readers the Cyrillic site's form as the twin.

import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';
import type { Words } from './words.ts';

const MONGOLIAN_ZERO = 0x1810;

/** Latin digits as Mongolian digits (U+1810–U+1819). */
export const mongolianDigits = (text: string) =>
	text.replace(/\d/g, (d) => String.fromCodePoint(MONGOLIAN_ZERO + Number(d)));

// A no-break space between thousands, as Mongolian typesetting has it.
const grouped = (n: number, separator: string) =>
	Math.trunc(n)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

export function formatNumber(n: number, locale: Locale = getLocale()): string {
	if (isBichig(locale)) return mongolianDigits(String(Math.trunc(n)));
	return grouped(n, locale === 'en' ? ',' : '\u00A0');
}

const ENGLISH_DATE = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC'
});

/** A day (`YYYY-MM-DD`, or the start of an ISO time) as the language writes it. */
export function formatDate(iso: string, locale: Locale = getLocale()): string {
	const day = iso.slice(0, 10);
	if (locale === 'en') return ENGLISH_DATE.format(new Date(`${day}T00:00:00Z`));
	const dotted = day.replaceAll('-', '.');
	// Noto Sans Mongolian has no full stop of the Latin kind; it has the middle dot.
	return isBichig(locale) ? mongolianDigits(day.replaceAll('-', '\u00B7')) : dotted;
}

const UNITS: Record<'en' | 'mn', readonly string[]> = {
	en: ['B', 'KB', 'MB', 'GB'],
	mn: ['Б', 'КБ', 'МБ', 'ГБ']
};

/** A file's size, in the units of a download list. Always across, so in Latin digits. */
export function formatBytes(bytes: number, locale: Locale = getLocale()): string {
	const units = UNITS[locale === 'mn-MN' ? 'mn' : 'en'];
	let value = bytes;
	let unit = 0;
	while (value >= 1000 && unit < units.length - 1) {
		value /= 1000;
		unit++;
	}
	const shown = unit === 0 || value >= 100 ? Math.round(value).toString() : value.toFixed(1);
	return `${shown} ${units[unit]}`;
}

/** A number to show, with its Cyrillic twin on the bichig site. */
export const sayNumber = (n: number): Words =>
	isBichig() ? { text: formatNumber(n), twin: formatNumber(n, SPOKEN) } : formatNumber(n);

/** A day to show, with its Cyrillic twin on the bichig site. */
export const sayDate = (iso: string): Words =>
	isBichig() ? { text: formatDate(iso), twin: formatDate(iso, SPOKEN) } : formatDate(iso);

type Options = { locale?: Locale };

/**
 * A message with values that are numbers or days, each written as the
 * language writes it, in the page's language and in its twin's.
 */
export function sayFormatted<K extends string>(
	message: (inputs: Record<K, string>, options?: Options) => string,
	values: Record<K, { number: number } | { date: string }>
): Words {
	const inputs = (locale: Locale) =>
		Object.fromEntries(
			Object.entries<{ number: number } | { date: string }>(values).map(([key, v]) => [
				key,
				'number' in v ? formatNumber(v.number, locale) : formatDate(v.date, locale)
			])
		) as Record<K, string>;
	const text = message(inputs(getLocale()));
	return isBichig() ? { text, twin: message(inputs(SPOKEN), { locale: SPOKEN }) } : text;
}
