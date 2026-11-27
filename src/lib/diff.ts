import type { Word } from './words.ts';

type Misspelling = NonNullable<Word['misspellings']>[number];
type Review = NonNullable<Word['review']>;

/** The spelling itself: compared as script, the romanization carried along to show it. */
export interface Spelling {
	bichig: string;
	roman: string;
}

export type FieldChange =
	| { field: 'bichig'; from?: Spelling; to: Spelling }
	/** The same script written in another romanization (γ for g, say). */
	| { field: 'roman'; from?: string; to: string }
	| { field: 'cyrillic'; from: string[]; to: string[]; added: string[]; removed: string[] }
	| { field: 'misspellings'; added: Misspelling[]; removed: Misspelling[] }
	| { field: 'review'; from?: Review; to?: Review }
	| {
			field: 'lang' | 'kind' | 'pos' | 'status' | 'unstableN' | 'replacedBy';
			from?: string | number | boolean;
			to?: string | number | boolean;
	  };

export type Field = FieldChange['field'];

/** The order changes are listed in: the entry's own field order. */
export const DIFF_FIELDS: readonly Field[] = [
	'bichig',
	'roman',
	'lang',
	'cyrillic',
	'kind',
	'pos',
	'status',
	'misspellings',
	'unstableN',
	'review',
	'replacedBy'
];

const SCALARS = ['lang', 'kind', 'pos', 'status', 'unstableN', 'replacedBy'] as const;

const sameReview = (a?: Review, b?: Review) =>
	a === b || (!!a && !!b && a.by === b.by && a.date === b.date && a.basis === b.basis);

/**
 * What changed from one state of an entry to the next, field by field, in the entry's field
 * order. `before` is null for an entry's first state, where every field it has is new.
 * Spellings are compared in script, never in romanization.
 */
export function diffWords(before: Word | null, after: Word): FieldChange[] {
	const out: FieldChange[] = [];

	if (!before || before.bichig !== after.bichig) {
		out.push({
			field: 'bichig',
			from: before ? { bichig: before.bichig, roman: before.roman } : undefined,
			to: { bichig: after.bichig, roman: after.roman }
		});
	} else if (before.roman !== after.roman) {
		out.push({ field: 'roman', from: before.roman, to: after.roman });
	}

	const was = before?.cyrillic ?? [];
	if (was.join('\n') !== after.cyrillic.join('\n')) {
		out.push({
			field: 'cyrillic',
			from: was,
			to: after.cyrillic,
			added: after.cyrillic.filter((c) => !was.includes(c)),
			removed: was.filter((c) => !after.cyrillic.includes(c))
		});
	}

	const old = before?.misspellings ?? [];
	const now = after.misspellings ?? [];
	const added = now.filter((m) => !old.some((o) => o.bichig === m.bichig));
	const removed = old.filter((o) => !now.some((m) => m.bichig === o.bichig));
	if (added.length > 0 || removed.length > 0) out.push({ field: 'misspellings', added, removed });

	if (!sameReview(before?.review, after.review)) {
		out.push({ field: 'review', from: before?.review, to: after.review });
	}

	for (const field of SCALARS) {
		const from = before?.[field];
		const to = after[field];
		if (from !== to) out.push({ field, from, to });
	}

	return out.sort((a, b) => DIFF_FIELDS.indexOf(a.field) - DIFF_FIELDS.indexOf(b.field));
}
