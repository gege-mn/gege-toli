// The definitions, a set of their own under their own licence: `definitions/` at the top of the
// repository, never part of `data/` or its downloads.

export interface Phrase {
	/** The set phrase the word stands in. */
	text: string;
	meaning?: string;
	examples?: string[];
}

export interface Sense {
	/** What the word means, plain text in Cyrillic; empty when the sense is only its phrases. */
	text: string;
	/** What kind of word or use it is: ургамал, хуучирсан, шилжсэн. */
	tags?: string[];
	examples?: string[];
	phrases?: Phrase[];
}

/** One line of `definitions/definitions.jsonl`: a headword as the dictionary defines it. */
export interface Definition {
	/** Its number in the set, from 1. */
	n: number;
	/** The headword and its other forms, lower case, without the homonym's numeral. */
	cyrillic: string[];
	/** Which of several words written alike it is: 1, 2, 3. */
	homonym?: number;
	/** The entries of `data/` it defines, ascending; none when the dictionary has no such word. */
	words: number[];
	senses: Sense[];
}
