// Numbers and dates as each language writes them. On the bichig site digits
// are Mongolian digits, as the shell writes them in its own text.

import { m } from '#lib/paraglide/messages.js';
import type { Term } from '#lib/content/glossary.ts';
import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';
import { phrase } from '#lib/shell/text.ts';
import type { Words } from './words.ts';

const ZERO = 0x1810;

export const mongolDigits = (text: string) =>
	text.replace(/\d/g, (d) => String.fromCodePoint(ZERO + Number(d)));

/** A number that names something (an entry, an event): no grouping, Mongolian digits in bichig. */
export const numeral = (n: number, locale: Locale = getLocale()) =>
	isBichig(locale) ? mongolDigits(String(n)) : String(n);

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
			year: mongolDigits(String(d.getUTCFullYear())),
			month: mongolDigits(String(d.getUTCMonth() + 1)),
			day: mongolDigits(String(d.getUTCDate()))
		},
		{ locale }
	);
	return { text, twin: across(iso, SPOKEN) };
}

/** The time of day in UTC, `09:05 UTC`, written across in every language. */
export const clock = (iso: string) => `${iso.slice(11, 16)} UTC`;

/** A glossary term's name: its bichig on the bichig site, read out in Cyrillic. */
export function termLabel(term: Term, locale: Locale = getLocale()): Words {
	return isBichig(locale)
		? { text: phrase(term.roman), twin: term.label['mn-MN'] }
		: term.label[locale === 'en' ? 'en' : 'mn-MN'];
}

/** What a glossary term means. The bichig site reads it in Cyrillic, as it reads long texts. */
export const termMeaning = (term: Term, locale: Locale = getLocale()) =>
	term.meaning[locale === 'en' ? 'en' : 'mn-MN'];
