// A split as the split page builds it from what the editor picks: the Cyrillic spellings and
// misspellings that move to a new entry, and that entry's kind and parts of speech.

import { canonicalWord, type Kind, type Pos, type Word } from '../words.ts';
import type { Proposal } from './diff.ts';

export interface SplitPick {
	/** Cyrillic spellings that move to the new entry. */
	move: readonly string[];
	/** Misspellings (their bichig) that move to the new entry. */
	moveMisspellings: readonly string[];
	kind: Kind;
	pos: readonly Pos[];
}

/**
 * The part that stays keeps all else the entry says. The new entry is the name of the same kind
 * of thing, in the same country and places and from the same languages; which part an
 * abbreviation, an English name or a count of bearers belongs to nobody has said, so they stay.
 */
export function splitParts(base: Proposal, pick: SplitPick): { keep: Proposal; into: Proposal } {
	const moving = new Set(pick.move);
	const movingMs = new Set(pick.moveMisspellings);
	const stays = (base.misspellings ?? []).filter((s) => !movingMs.has(s.bichig));
	const goes = (base.misspellings ?? []).filter((s) => movingMs.has(s.bichig));
	const keep: Proposal = { ...base, cyrillic: base.cyrillic.filter((c) => !moving.has(c)) };
	if (stays.length > 0) keep.misspellings = stays;
	else delete keep.misspellings;
	const { lang, bichig, roman, names, code, within, origin, unstableN } = base;
	const into: Proposal = canonicalWord({
		lang,
		bichig,
		roman,
		cyrillic: base.cyrillic.filter((c) => moving.has(c)),
		kind: base.kind === 'name' ? base.kind : pick.kind,
		pos: base.kind === 'name' || pick.pos.length === 0 ? undefined : [...pick.pos],
		names,
		code,
		within,
		origin,
		misspellings: goes.length > 0 ? goes : undefined,
		unstableN
	} as Word);
	return { keep, into };
}
