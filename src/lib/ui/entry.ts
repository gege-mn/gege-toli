import type { Word } from '#lib/words.ts';

/** What a list shows of an entry (`EntryItem`). */
export type EntrySummary = Pick<
	Word,
	| 'id'
	| 'bichig'
	| 'roman'
	| 'cyrillic'
	| 'kind'
	| 'status'
	| 'names'
	| 'short'
	| 'en'
	| 'replacedBy'
>;

/** An entry in a list that also says what the word means: the start of its first sense. */
export type EntryWithGist = EntrySummary & { gist?: string };

/** One written like another, with what may tell the two apart. */
export type LookAlike = EntryWithGist & Pick<Word, 'pos'>;

export function summary(w: EntrySummary): EntrySummary {
	const s: EntrySummary = {
		id: w.id,
		bichig: w.bichig,
		roman: w.roman,
		cyrillic: w.cyrillic,
		kind: w.kind,
		status: w.status
	};
	if (w.names !== undefined) s.names = w.names;
	if (w.short !== undefined) s.short = w.short;
	if (w.en !== undefined) s.en = w.en;
	if (w.replacedBy !== undefined) s.replacedBy = w.replacedBy;
	return s;
}
