import type { Word } from '#lib/words.ts';

/** What a list shows of an entry (`EntryItem`). */
export type EntrySummary = Pick<Word, 'id' | 'bichig' | 'roman' | 'cyrillic' | 'status'> & {
	replacedBy?: number;
};

export function summary(w: EntrySummary): EntrySummary {
	const s: EntrySummary = {
		id: w.id,
		bichig: w.bichig,
		roman: w.roman,
		cyrillic: w.cyrillic,
		status: w.status
	};
	if (w.replacedBy !== undefined) s.replacedBy = w.replacedBy;
	return s;
}
