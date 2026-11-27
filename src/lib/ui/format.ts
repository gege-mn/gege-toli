// Numbers, dates, sizes and glossary terms as each language writes them. The
// bichig site writes Mongolian digits, as its interface text does, and gives
// screen readers the Cyrillic site's form as the twin.

import { m } from '#lib/paraglide/messages.js';
import {
	KIND_TERMS,
	POS_TERMS,
	ROLE_TERMS,
	STATUS_TERMS,
	type Term
} from '#lib/content/glossary.ts';
import type { Role } from '#lib/session.ts';
import { numbered } from '#lib/people.ts';
import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';
import { mongolianDigits, phrase } from '#lib/shell/text.ts';
import type { Kind, Pos, Status } from '#lib/words.ts';
import type { Words } from './words.ts';

// A no-break space between thousands, as Mongolian typesetting has it.
const grouped = (n: number, separator: string) =>
	Math.trunc(n)
		.toString()
		.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

export function formatNumber(n: number, locale: Locale = getLocale()): string {
	// Noto Sans Mongolian has no comma but draws the no-break space.
	if (isBichig(locale)) return mongolianDigits(grouped(n, '\u00A0'));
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
	if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return iso;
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

/** A number that names something (an entry, an event): no grouping, Mongolian digits in bichig. */
export const numeral = (n: number, locale: Locale = getLocale()) =>
	isBichig(locale) ? mongolianDigits(String(n)) : String(n);

/** Figures put together (`40% / 60%`), written for a language, with their twin on the bichig site. */
export const sayFigures = (write: (locale: Locale) => string): Words =>
	isBichig() ? { text: write(getLocale()), twin: write(SPOKEN) } : write(getLocale());

/** A number that names something, with its Cyrillic twin on the bichig site. */
export const sayNumeral = (n: number): Words =>
	isBichig() ? { text: numeral(n), twin: String(n) } : String(n);

/** An entry's, an event's or a person's number, `№ 12`, with its twin on the bichig site. */
export const sayNumbered = (n: number): Words =>
	isBichig() ? { text: `№ ${numeral(n)}`, twin: numbered(n) } : numbered(n);

const across = (iso: string, locale: Locale) =>
	new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'mn', {
		dateStyle: 'medium',
		timeZone: 'UTC'
	}).format(new Date(iso));

/**
 * A day, from an ISO time or a `YYYY-MM-DD` date, in UTC: the same for every reader, as the
 * page is. In bichig the digits are Mongolian and screen readers are given the Cyrillic.
 */
export function day(iso: string, locale: Locale = getLocale()): Words {
	if (!isBichig(locale)) return across(iso, locale);
	const d = new Date(iso);
	const text = m.log_date(
		{
			year: mongolianDigits(String(d.getUTCFullYear())),
			month: mongolianDigits(String(d.getUTCMonth() + 1)),
			day: mongolianDigits(String(d.getUTCDate()))
		},
		{ locale }
	);
	return { text, twin: across(iso, SPOKEN) };
}

/** The time of day in UTC, `09:05 UTC`, written across in every language. */
export const clock = (iso: string) => `${iso.slice(11, 16)} UTC`;

/** A glossary term's or a reason's name: its bichig on the bichig site, read out in Cyrillic. */
export function termLabel(
	term: Pick<Term, 'label' | 'roman'>,
	locale: Locale = getLocale()
): Words {
	return isBichig(locale)
		? { text: phrase(term.roman), twin: term.label['mn-MN'] }
		: term.label[locale === 'en' ? 'en' : 'mn-MN'];
}

/** What a glossary term means. The bichig site reads it in Cyrillic, as it reads long texts. */
export const termMeaning = (term: Pick<Term, 'meaning'>, locale: Locale = getLocale()) =>
	term.meaning[locale === 'en' ? 'en' : 'mn-MN'];

export const roleLabel = (role: Role, locale: Locale = getLocale()) =>
	termLabel(ROLE_TERMS[role], locale);

export const statusLabel = (status: Status, locale: Locale = getLocale()) =>
	termLabel(STATUS_TERMS[status], locale);

export const kindLabel = (kind: Kind, locale: Locale = getLocale()) =>
	termLabel(KIND_TERMS[kind], locale);

export const posLabel = (pos: Pos, locale: Locale = getLocale()) =>
	termLabel(POS_TERMS[pos], locale);
