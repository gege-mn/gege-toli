// What tells words written alike apart, in a word or two under each: which хар is which.

import { POS_TERMS, STATUS_TERMS } from '#lib/content/glossary.ts';
import { numbered } from '#lib/people.ts';
import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
import type { LookAlike } from '#lib/ui/entry.ts';
import { nameText, termText } from '#lib/ui/format.ts';
import { langOf } from '#lib/ui/html.ts';
import { nameOf } from './senses.ts';

/** More words written alike than these, the page's own among them, wait at the end of the page. */
export const FEW = 6;

/** A word among those written alike, and what it is called there. */
export interface Told {
	id: number;
	bichig: string;
	caption: string;
	lang: string;
}

const lower = (text: string) => text.toLowerCase();

/**
 * Words written alike, ordinary ones before names, each with what it is called among them: its
 * Cyrillic, what it names, its part of speech or what it means, the first of these that no other
 * is. Where two are the same in all, the first is called what they are, and the other unchecked,
 * if one of them is not, or by its romanization. Of a person's name it is never said that nobody
 * has checked it (`standing`). So a word has one place and one caption on the pages of them all. The
 * bichig site says it in Cyrillic, as it does every caption.
 */
export function toldApart(words: readonly LookAlike[]): Told[] {
	const locale = getLocale();
	const said = isBichig(locale) ? SPOKEN : locale;
	const all = words
		.toSorted((a, b) => Number(a.kind === 'name') - Number(b.kind === 'name') || a.id - b.id)
		.map(({ id, bichig, roman, cyrillic: [headword], names, pos, gist, status }) => ({
			id,
			bichig,
			roman,
			headword,
			is: [
				names && nameText(names[0]),
				pos && termText(POS_TERMS[pos[0]], said),
				gist && nameOf(gist)
			].flatMap((text) => (text ? [lower(text)] : [])),
			unsure: status === 'unchecked',
			person: names?.includes('person') === true
		}));
	const taken = new Set<string>();
	return all.map((word, i) => {
		const { id, bichig, roman, headword, is, unsure, person } = word;
		const others = all.filter((other) => other !== word);
		const namesakes = others.filter((other) => lower(other.headword) === lower(headword));
		const besides = [
			...(unsure && !person && namesakes.some((other) => !other.unsure)
				? [lower(termText(STATUS_TERMS.unchecked, said))]
				: []),
			roman,
			numbered(id)
		];
		const caption =
			(namesakes.length > 0 ? undefined : headword) ??
			is.find((text) => !others.some((other) => other.is.includes(text))) ??
			is.find((text) => !all.slice(0, i).some((other) => other.is.includes(text))) ??
			besides.find((text) => !taken.has(text)) ??
			roman;
		taken.add(caption);
		return { id, bichig, caption, lang: caption === roman ? 'mn-Latn' : langOf(caption) };
	});
}
