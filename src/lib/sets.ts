import { groupOf, onEarth } from './names.ts';
import type { Word } from './words.ts';

/** The parts of the dictionary, each with a shelf of its own. */
export const SETS = ['words', 'people', 'places', 'bodies', 'others'] as const;
export type WordSet = (typeof SETS)[number];

/** A name stands with its first kind: the people, what is on the map, the bodies, all others. */
export function setOf({ kind, names }: Pick<Word, 'kind' | 'names'>): WordSet {
	if (kind !== 'name' || names === undefined) return 'words';
	if (onEarth(names[0])) return 'places';
	const group = groupOf(names[0]);
	return group === 'people' || group === 'bodies' ? group : 'others';
}
