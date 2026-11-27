// Numbers, days and times as each language writes them. The bichig site
// writes Mongolian digits, grouped by a no-break space, which Noto Sans
// Mongolian draws (it has no comma); the others follow Intl. Times are UTC,
// as the event log keeps them, and say so.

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

/** A day, in UTC. */
export function formatDate(iso: string, locale: Locale = getLocale()): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	if (isBichig(locale)) return mongolianDigits(iso.slice(0, 10).replaceAll('-', '.'));
	return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

/** A day and a time to the minute, in UTC. */
export function formatTime(iso: string, locale: Locale = getLocale()): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return iso;
	const d = date.toISOString();
	if (isBichig(locale)) {
		return mongolianDigits(`${d.slice(0, 10).replaceAll('-', '.')} ${d.slice(11, 16)}`) + ' UTC';
	}
	return (
		new Intl.DateTimeFormat(locale, {
			dateStyle: 'medium',
			timeStyle: 'short',
			hourCycle: 'h23',
			timeZone: 'UTC'
		}).format(date) + ' UTC'
	);
}
