// Where a place lies, said apart of each thing its name names: the soum Орхон lies in its aimags,
// the river in those it flows through.

import { NAMES, type Names } from './names.ts';

export type Within = { [name in Names]?: number[] };

/** One place that an entry lies in, as one of the things it names. */
export interface Lies {
	name: Names;
	/** The place's entry. */
	place: number;
}

/** All that a `within` says, one by one. */
export const lies = (within: Within | undefined): Lies[] =>
	NAMES.flatMap((name) => (within?.[name] ?? []).map((place) => ({ name, place })));

/** The places that an entry lies in, each once. */
export const placesOf = (within: Within | undefined): number[] => [
	...new Set(lies(within).map(({ place }) => place))
];
