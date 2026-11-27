// Numbers and dates as each language writes them. The bichig site writes
// Mongolian digits, grouped by a no-break space, which Noto Sans Mongolian
// draws (it has no comma); the others follow Intl.

import { getLocale, isBichig, type Locale } from '#lib/shell/locale.ts';

const MONGOLIAN_ZERO = 0x1810;

/** Latin digits → Mongolian digits; anything else as it is. */
export const mongolianDigits = (text: string) =>
	text.replace(/[0-9]/g, (d) => String.fromCodePoint(MONGOLIAN_ZERO + Number(d)));

export function formatNumber(n: number, locale: Locale = getLocale()): string {
	if (isBichig(locale)) {
		return mongolianDigits(new Intl.NumberFormat('en').format(n).replaceAll(',', ' '));
	}
	return new Intl.NumberFormat(locale).format(n);
}

/** A day, in UTC: the event log's times are UTC, and a day should not move with the reader. */
export function formatDate(iso: string, locale: Locale = getLocale()): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	if (isBichig(locale)) return mongolianDigits(iso.slice(0, 10).replaceAll('-', '.'));
	return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}
