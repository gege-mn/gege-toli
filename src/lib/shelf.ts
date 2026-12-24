import type { WordSet } from './sets.ts';
import type { Names } from './words.ts';

/** A word as it stands on a shelf. */
export interface ShelfWord {
	id: number;
	bichig: string;
	/** The headword. */
	cyrillic: string;
	names?: Names[];
}

/** Neighbours in the order of the script, live entries of one set only. */
export interface Shelf {
	set: WordSet;
	words: ShelfWord[];
	/** Where the entry the shelf was opened at stands in `words`; -1 when it has none. */
	at: number;
	/** Whether there are more words before the first and after the last. */
	before: boolean;
	after: boolean;
}
