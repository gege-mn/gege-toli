import { FIELDS, type Word } from '../words.ts';

/** What a suggestion proposes: the entry's words, without its number, status and review. */
export type Proposal = Omit<Word, 'id' | 'status' | 'review'>;

/** A split, as a pending editor's action keeps it: what stays, and the new entry. */
export interface SplitProposal {
	keep: Proposal;
	into: Proposal;
}

const OMITTED = new Set(['id', 'status', 'review']);
export const PROPOSAL_FIELDS = FIELDS.filter((f) => !OMITTED.has(f));

/** The entry's proposal: what a suggestion against it starts from. */
export function proposalOf(word: Word): Proposal {
	const out = { ...word } as Partial<Word>;
	delete out.id;
	delete out.status;
	delete out.review;
	return out as Proposal;
}

type Misspelling = NonNullable<Word['misspellings']>[number];

/**
 * Whether two proposals are the same words. The romanization is not compared: each spells its
 * bichig, and two romanizations of one bichig are one spelling.
 */
export function sameProposal(a: Proposal, b: Proposal): boolean {
	const ms = (p: Proposal) => (p.misspellings ?? []).map((m) => m.bichig).join('\n');
	return (
		a.lang === b.lang &&
		a.bichig === b.bichig &&
		a.cyrillic.join('\n') === b.cyrillic.join('\n') &&
		a.kind === b.kind &&
		a.pos === b.pos &&
		ms(a) === ms(b) &&
		a.unstableN === b.unstableN &&
		a.replacedBy === b.replacedBy
	);
}

export type DiffChange = 'same' | 'changed' | 'added' | 'removed';

export type FieldDiff =
	| {
			field: 'lang' | 'bichig' | 'roman' | 'kind' | 'pos' | 'unstableN' | 'replacedBy';
			change: DiffChange;
			before?: string | number | boolean;
			after?: string | number | boolean;
	  }
	| {
			field: 'cyrillic';
			change: DiffChange;
			before: string[];
			after: string[];
			added: string[];
			removed: string[];
	  }
	| {
			field: 'misspellings';
			change: DiffChange;
			before: Misspelling[];
			after: Misspelling[];
			added: Misspelling[];
			removed: Misspelling[];
	  };

const changeOf = (had: boolean, has: boolean, same: boolean): DiffChange =>
	!had ? 'added' : !has ? 'removed' : same ? 'same' : 'changed';

/**
 * Field by field, what the proposal changes in the entry (`before`, null for a new entry), in
 * the canonical field order. Fields neither has are left out. Lists say what was added and
 * removed; the Cyrillic list is ordered (the first is the headword), so a reordering is a change.
 */
export function diffProposal(before: Proposal | null, after: Proposal): FieldDiff[] {
	const b = (before ?? {}) as Partial<Proposal>;
	const out: FieldDiff[] = [];
	for (const field of PROPOSAL_FIELDS) {
		const x = b[field as keyof Proposal];
		const y = after[field as keyof Proposal];
		if (x === undefined && y === undefined) continue;
		if (field === 'cyrillic') {
			const was = (x as string[] | undefined) ?? [];
			const now = (y as string[] | undefined) ?? [];
			out.push({
				field,
				change: changeOf(x !== undefined, y !== undefined, was.join('\n') === now.join('\n')),
				before: was,
				after: now,
				added: now.filter((c) => !was.includes(c)),
				removed: was.filter((c) => !now.includes(c))
			});
		} else if (field === 'misspellings') {
			const was = (x as Misspelling[] | undefined) ?? [];
			const now = (y as Misspelling[] | undefined) ?? [];
			const has = (list: Misspelling[], m: Misspelling) => list.some((o) => o.bichig === m.bichig);
			const added = now.filter((m) => !has(was, m));
			const removed = was.filter((m) => !has(now, m));
			out.push({
				field,
				change: changeOf(
					x !== undefined,
					y !== undefined,
					added.length === 0 && removed.length === 0
				),
				before: was,
				after: now,
				added,
				removed
			});
		} else {
			const same = field === 'roman' ? b.bichig === after.bichig : x === y;
			out.push({
				field: field as 'lang',
				change: changeOf(x !== undefined, y !== undefined, same),
				...(x !== undefined ? { before: x as string } : {}),
				...(y !== undefined ? { after: y as string } : {})
			});
		}
	}
	return out;
}
