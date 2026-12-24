import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { POS_TERMS } from '#lib/content/glossary.ts';
import { m } from '#lib/paraglide/messages.js';
import { formatCount } from '#lib/shell/numbers.ts';
import { nameText } from '#lib/ui/format.ts';
import type { Word } from '#lib/words.ts';

/** One thing a word's line says of it, perhaps an entry of its own. */
export interface Fact {
	text: string;
	lang?: string;
	id?: number;
}

/**
 * What stands under a headword, on the one line: a word's romanization and part of speech; of a
 * name, what it names, the `places` that lies in, how many people bear it, what it is called in
 * English and for short. The bichig site says it in Cyrillic, beside the Cyrillic it is about.
 */
export function facts(
	word: Word,
	places: readonly { id: number; cyrillic: string[] }[] = []
): Fact[] {
	const locale = getLocale();
	const said = isBichig(locale) ? SPOKEN : locale;
	const across = said === 'en' ? 'en' : 'mn-MN';
	const out: Fact[] = [];
	// The script itself stands beside it on the bichig site.
	if (!isBichig(locale)) out.push({ text: word.roman, lang: 'mn-Latn' });
	if (word.pos && !isBichig(locale))
		out.push({ text: POS_TERMS[word.pos].label[across].toLowerCase() });
	if (word.names) out.push({ text: word.names.map((name) => nameText(name)).join(', ') });
	for (const { id, cyrillic } of places)
		if (id !== word.id) out.push({ text: cyrillic[0], lang: 'mn-Cyrl', id });
	if (word.bearers) {
		const count = formatCount(word.bearers);
		out.push({ text: m.entry_bearers({ count }, { locale: said }) });
	}
	for (const short of word.short ?? []) out.push({ text: short, lang: 'mn-Cyrl' });
	if (word.en) out.push({ text: word.en, lang: 'en' });
	return out;
}
