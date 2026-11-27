import { canonicalWord, FIELDS, wordProblems, type Status, type Word } from '../../words.ts';
import { EditorialError, LIMITS } from './common.ts';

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

/** The proposal as a Word with `status` and `review`, for the entries layer to check and write. */
export const wordOf = (p: Proposal, status: Status, review: Word['review']) =>
	({ ...p, status, ...(review ? { review } : {}) }) as Omit<Word, 'id'>;

const chars = (v: unknown) => (typeof v === 'string' ? [...v].length : 0);

/** What in an untrusted proposal is over the size limits; the rest is for `wordProblems`. */
export function sizeProblems(value: Record<string, unknown>): string[] {
	const out: string[] = [];
	const over = (what: string, v: unknown, max: number) => {
		if (chars(v) > max) out.push(`${what} is over ${max} characters`);
	};
	over('bichig', value.bichig, LIMITS.bichig);
	over('roman', value.roman, LIMITS.roman);
	if (Array.isArray(value.cyrillic)) {
		if (value.cyrillic.length > LIMITS.cyrillicForms) {
			out.push(`over ${LIMITS.cyrillicForms} Cyrillic forms`);
		} else value.cyrillic.forEach((c, i) => over(`cyrillic ${i + 1}`, c, LIMITS.cyrillic));
	}
	if (Array.isArray(value.misspellings)) {
		if (value.misspellings.length > LIMITS.misspellings) {
			out.push(`over ${LIMITS.misspellings} misspellings`);
		} else {
			value.misspellings.forEach((m: unknown, i) => {
				if (typeof m !== 'object' || m === null) return;
				const { bichig, roman } = m as Record<string, unknown>;
				over(`misspelling ${i + 1} bichig`, bichig, LIMITS.bichig);
				over(`misspelling ${i + 1} roman`, roman, LIMITS.roman);
			});
		}
	}
	for (const key of ['lang', 'kind', 'pos'] as const) over(key, value[key], 32);
	return out;
}

/**
 * A proposal from untrusted input, in canonical order, and what is wrong with it alone.
 * `replacedBy` is only an editor's, when rejecting an entry. One over the size limits is
 * refused at once (`too-large`), before anything else reads it.
 */
export function readProposal(
	value: unknown,
	options: { replacedBy?: boolean } = {}
): { proposal: Proposal; problems: string[] } {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return { proposal: value as Proposal, problems: ['not an object'] };
	}
	const large = sizeProblems(value as Record<string, unknown>);
	if (large.length > 0) throw new EditorialError('too-large', large);
	const problems: string[] = [];
	for (const key of Object.keys(value)) {
		if (OMITTED.has(key)) problems.push(`a proposal does not set ${key}`);
	}
	const raw = { ...(value as Record<string, unknown>) };
	for (const key of OMITTED) delete raw[key];
	if ('replacedBy' in raw && !options.replacedBy) {
		problems.push('a proposal does not set replacedBy');
		delete raw.replacedBy;
	}
	const proposal = proposalOf(canonicalWord(raw as unknown as Word));
	const { replacedBy, ...rest } = proposal;
	problems.push(...wordProblems({ id: 1, ...rest, status: 'unreviewed' }));
	if (replacedBy !== undefined && !(Number.isInteger(replacedBy) && replacedBy >= 1)) {
		problems.push('replacedBy is not an entry number');
	}
	return { proposal, problems };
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
