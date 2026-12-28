import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { KIND_TERMS, NAME_TERMS, POS_TERMS, STATUS_TERMS } from '#lib/content/glossary.ts';
import { m } from '#lib/paraglide/messages.js';
import { formatCount } from '#lib/shell/numbers.ts';
import { termText } from '#lib/ui/format.ts';
import type { Names, Word } from '#lib/words.ts';

/** One thing a word's line says of it. */
export interface Fact {
	text: string;
	lang?: string;
	/** Where that is: a soum's aimags. One without an `id` is the entry itself. */
	places?: { text: string; id?: number }[];
}

/**
 * What stands under a headword, on the one line: its romanization; what it is, where it is more
 * than a word, and its parts of speech; of a name, what it names, each with the `places` that
 * lies in, how many people bear it, what it is called in English and for short. The bichig site
 * says it in Cyrillic, beside the Cyrillic it is about.
 */
export function facts(
	word: Word,
	places: Partial<Record<Names, readonly { id: number; cyrillic: string[] }[]>> = {}
): Fact[] {
	const locale = getLocale();
	const said = isBichig(locale) ? SPOKEN : locale;
	const listed = (terms: readonly Parameters<typeof termText>[0][]) =>
		out.push({ text: terms.map((term) => termText(term, said).toLowerCase()).join(', ') });
	const out: Fact[] = [];
	// The script itself stands beside it on the bichig site.
	if (!isBichig(locale)) out.push({ text: word.roman, lang: 'mn-Latn' });
	if (word.kind !== 'word' && word.kind !== 'name') listed([KIND_TERMS[word.kind]]);
	if (word.pos) listed(word.pos.map((pos) => POS_TERMS[pos]));
	if (Object.keys(places).length === 0 && word.names)
		listed(word.names.map((name) => NAME_TERMS[name]));
	else
		for (const name of word.names ?? []) {
			listed([NAME_TERMS[name]]);
			out[out.length - 1].places = places[name]?.map(({ id, cyrillic: [text] }) =>
				id === word.id ? { text } : { text, id }
			);
		}
	if (word.bearers) {
		const count = formatCount(word.bearers);
		out.push({ text: m.entry_bearers({ count }, { locale: said }) });
	}
	for (const short of word.short ?? []) out.push({ text: short, lang: 'mn-Cyrl' });
	if (word.en) out.push({ text: word.en, lang: 'en' });
	return out;
}

/**
 * How far a word can be trusted, at the end of that line: an editor has confirmed it, or nobody has
 * looked yet. A person's name says nothing of it, and a rejected spelling says it over its headword.
 */
export function standing({
	status,
	names
}: Pick<Word, 'status' | 'names'>): { text: string; sure: boolean } | null {
	if (status === 'rejected' || names?.includes('person')) return null;
	const locale = getLocale();
	const text = termText(STATUS_TERMS[status], isBichig(locale) ? SPOKEN : locale);
	return status === 'unchecked' ? { text: text.toLowerCase(), sure: false } : { text, sure: true };
}
