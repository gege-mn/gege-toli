import { dayOf, partsOf } from '#lib/day.ts';
import { getLocale, type Locale } from './locale.ts';

// Every language writes Latin digits, the bichig site too, beside the script:
// in a column they lie on their side with the words around them (owner,
// 2026-11-28; titem writes its counts the same way).
const COUNT = new Intl.NumberFormat('en-US');

/** A count, grouped by commas in every language: 53,643. */
export const formatCount = (n: number) => COUNT.format(Math.trunc(n));

export function countFormat(): (n: number) => string {
	return formatCount;
}

// titem writes English days the same way, short and in American order.
const ENGLISH_DATE = new Intl.DateTimeFormat('en-US', {
	dateStyle: 'medium',
	timeZone: 'UTC'
});

/**
 * A day, from a `YYYY-MM-DD` date or an ISO time, whose day is Ulaanbaatar's, the same for
 * every reader: Mongolian as 2026.11.28, English as Nov 28, 2026.
 */
export function formatDay(iso: string, locale: Locale = getLocale()): string {
	if (Number.isNaN(Date.parse(iso))) return iso;
	const day = dayOf(iso);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return iso;
	if (locale === 'en') return ENGLISH_DATE.format(new Date(`${day}T00:00:00Z`));
	return day.replaceAll('-', '.');
}

export function dateFormat(locale: Locale = getLocale()): (iso: string) => string {
	return (iso) => formatDay(iso, locale);
}

/** The time of day of an ISO time, `17:05`, in Ulaanbaatar. */
export const formatClock = (iso: string) =>
	Number.isNaN(Date.parse(iso)) ? iso : partsOf(iso).time;

/** An ISO time as a day and its time in Ulaanbaatar: `2026.11.28 17:05`. */
export function formatMoment(iso: string, locale: Locale = getLocale()): string {
	if (iso.length <= 10 || Number.isNaN(Date.parse(iso))) return formatDay(iso, locale);
	const { day, time } = partsOf(iso);
	return `${formatDay(day, locale)}${locale === 'en' ? ',' : ''} ${time}`;
}
