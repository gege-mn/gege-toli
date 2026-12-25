// An entry's standing: one number that puts in order the entries a query matches equally well.
// Ordinary words come first, then places, organizations, the other names and people, the names
// most people bear first; then in the order of `STATUSES`, verified first.

import { setOf, type WordSet } from '../sets.ts';
import { STATUSES, type Word } from '../words.ts';

export const SET_ORDER: readonly WordSet[] = ['words', 'places', 'bodies', 'others', 'people'];

/** How many standings each set has, one set after another. */
export const SET_SPAN = 2 ** 22;
/** More people than bear any name. */
const MOST = SET_SPAN / STATUSES.length - 1;

export const standing = (word: Word) =>
	SET_ORDER.indexOf(setOf(word)) * SET_SPAN +
	(MOST - Math.min(word.bearers ?? 0, MOST)) * STATUSES.length +
	STATUSES.indexOf(word.status);

/** SQL for whether a standing is a rejected entry's. */
export const REJECTED = `standing % ${STATUSES.length} = ${STATUSES.indexOf('rejected')}`;

/** More entries than there will ever be. */
export const TEXT_SPAN = 2 ** 24;
/**
 * The number of an entry's row in `search_text`: its standing, then its own number. FTS5 gives the
 * rows of a match in their order and no other cheaply, so the first of a common text are the best,
 * and those of a set lie together.
 */
export const textNumber = (word: Word) => standing(word) * TEXT_SPAN + word.id;
