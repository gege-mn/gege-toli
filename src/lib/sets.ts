import type { Names, Word } from './words.ts';

/** The parts of the dictionary, each with a shelf of its own. */
export const SETS = ['words', 'people', 'places', 'bodies'] as const;
export type WordSet = (typeof SETS)[number];

export const setOfNames = (names: readonly Names[] | undefined): WordSet =>
	names === undefined
		? 'words'
		: names[0] === 'person'
			? 'people'
			: names[0] === 'body'
				? 'bodies'
				: 'places';

export const setOf = (word: Pick<Word, 'names'>) => setOfNames(word.names);
