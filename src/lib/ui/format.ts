// Numbers, dates, sizes and glossary terms as each language writes them.
// Every language writes Latin digits (`src/lib/shell/numbers.ts`), so a number
// needs no twin: a screen reader reads it as it is, the bichig site's too.

import {
	GROUP_TERMS,
	KIND_TERMS,
	NAME_TERMS,
	POS_TERMS,
	ROLE_TERMS,
	STATUS_TERMS,
	type Term
} from '#lib/content/glossary.ts';
import type { Role } from '#lib/session.ts';
import { numbered } from '#lib/people.ts';
import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';
import { formatClock, formatCount, formatDay, formatMoment } from '#lib/shell/numbers.ts';
import { phrase } from '#lib/shell/text.ts';
import type { NameGroup } from '#lib/names.ts';
import type { Kind, Names, Pos, Status } from '#lib/words.ts';
import type { Words } from './words.ts';

/** A count, `53,643`, the same in every language. */
export const formatNumber = (n: number): string => formatCount(n);

/** A day (`YYYY-MM-DD`, or an ISO time's in Ulaanbaatar): `2026.11.28` in Mongolian. */
export const formatDate = (iso: string, locale: Locale = getLocale()): string =>
	formatDay(iso, locale);

const UNITS: Record<'en' | 'mn', readonly string[]> = {
	en: ['B', 'KB', 'MB', 'GB'],
	mn: ['Б', 'КБ', 'МБ', 'ГБ']
};

/** A file's size, in the units of a download list. */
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

/** A count to show. */
export const sayNumber = (n: number): Words => formatNumber(n);

/** A day to show. */
export const sayDate = (iso: string): Words => formatDate(iso);

type Options = { locale?: Locale };

/**
 * A message with values that are numbers or days. On the bichig site its words are bichig, so
 * it carries the Cyrillic message as its twin; the numbers are the same in both.
 */
export function sayFormatted<K extends string>(
	message: (inputs: Record<K, string>, options?: Options) => string,
	values: Record<K, { number: number } | { date: string }>
): Words {
	const inputs = (locale: Locale) =>
		Object.fromEntries(
			Object.entries<{ number: number } | { date: string }>(values).map(([key, v]) => [
				key,
				'number' in v ? formatNumber(v.number) : formatDate(v.date, locale)
			])
		) as Record<K, string>;
	const text = message(inputs(getLocale()));
	return isBichig() ? { text, twin: message(inputs(SPOKEN), { locale: SPOKEN }) } : text;
}

/** A number that names something (an entry, an event): no grouping. */
export const numeral = (n: number) => String(n);

/** Figures put together (`40% / 60%`), written for the page's language. */
export const sayFigures = (write: (locale: Locale) => string): Words => write(getLocale());

/** A number that names something. */
export const sayNumeral = (n: number): Words => String(n);

/** An entry's, an event's or a person's number: `№ 12`. */
export const sayNumbered = (n: number): Words => numbered(n);

/** A day, from a `YYYY-MM-DD` date or an ISO time's in Ulaanbaatar. */
export const day = (iso: string, locale: Locale = getLocale()): string => formatDate(iso, locale);

/** The time of day, `17:05`, in Ulaanbaatar. */
export const clock = (iso: string) => formatClock(iso);

/** A moment: its day and its time in Ulaanbaatar, `2026.11.28 17:05`. */
export const moment = (iso: string, locale: Locale = getLocale()): string =>
	formatMoment(iso, locale);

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

/** What a proper name names, to show. */
export const nameLabel = (name: Names, locale: Locale = getLocale()) =>
	termLabel(NAME_TERMS[name], locale);

/** The heading of a list of what such names name: many, in English. */
export const namesLabel = (name: Names, locale: Locale = getLocale()) =>
	locale === 'en' ? NAME_TERMS[name].many : nameLabel(name, locale);

export const groupLabel = (group: NameGroup, locale: Locale = getLocale()) =>
	termLabel(GROUP_TERMS[group], locale);

/** What a proper name names as plain text written across, which on the bichig site is Cyrillic. */
export const nameText = (name: Names, locale: Locale = getLocale()) =>
	termText(NAME_TERMS[name], locale);

/** The same of any term. */
export const termText = (term: Pick<Term, 'label'>, locale: Locale = getLocale()) =>
	term.label[locale === 'en' ? 'en' : 'mn-MN'];
