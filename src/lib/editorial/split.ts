// A split as the split page builds it from what the editor picks: the Cyrillic spellings and
// misspellings that move to a new entry, and that entry's kind and part of speech.

import type { Kind, Pos } from '../words.ts';
import type { Proposal } from './diff.ts';

export interface SplitPick {
	/** Cyrillic spellings that move to the new entry. */
	move: readonly string[];
	/** Misspellings (their bichig) that move to the new entry. */
	moveMisspellings: readonly string[];
	kind: Kind;
	pos: Pos | '';
}

export function splitParts(base: Proposal, pick: SplitPick): { keep: Proposal; into: Proposal } {
	const moving = new Set(pick.move);
	const movingMs = new Set(pick.moveMisspellings);
	const stays = (base.misspellings ?? []).filter((s) => !movingMs.has(s.bichig));
	const goes = (base.misspellings ?? []).filter((s) => movingMs.has(s.bichig));
	const keep: Proposal = { ...base, cyrillic: base.cyrillic.filter((c) => !moving.has(c)) };
	if (stays.length > 0) keep.misspellings = stays;
	else delete keep.misspellings;
	const into: Proposal = {
		lang: base.lang,
		bichig: base.bichig,
		roman: base.roman,
		cyrillic: base.cyrillic.filter((c) => moving.has(c)),
		kind: pick.kind,
		...(pick.pos !== '' ? { pos: pick.pos } : {}),
		...(goes.length > 0 ? { misspellings: goes } : {}),
		...(base.unstableN ? { unstableN: true as const } : {})
	};
	return { keep, into };
}
