import { FIELDS, type Names, type Origin, type Word } from './words.ts';

type Misspelling = NonNullable<Word['misspellings']>[number];
type Review = NonNullable<Word['review']>;

/** The spelling itself: compared as script, the romanization carried along to show it. */
export interface Spelling {
	bichig: string;
	roman: string;
}

interface Lists<T> {
	from: T[];
	to: T[];
	added: T[];
	removed: T[];
}

export type FieldChange =
	| { field: 'bichig'; from?: Spelling; to: Spelling }
	/** The same script written in another romanization (γ for g, say). */
	| { field: 'roman'; from?: string; to: string }
	| ({ field: 'cyrillic' | 'short' } & Lists<string>)
	| ({ field: 'names' } & Lists<Names>)
	/** The numbers of the places it lies in. */
	| ({ field: 'within' } & Lists<number>)
	| ({ field: 'origin' } & Lists<Origin>)
	| { field: 'misspellings'; added: Misspelling[]; removed: Misspelling[] }
	| { field: 'review'; from?: Review; to?: Review }
	| {
			field: (typeof SCALARS)[number];
			from?: string | number | boolean;
			to?: string | number | boolean;
	  };

export type Field = FieldChange['field'];

/** The order changes are listed in: the entry's own field order, its spelling first. */
const DIFF_FIELDS: readonly string[] = ['bichig', 'roman', ...FIELDS];

const LISTS = ['cyrillic', 'short', 'names', 'within', 'origin'] as const;
const SCALARS = [
	'lang',
	'en',
	'kind',
	'pos',
	'code',
	'bearers',
	'status',
	'unstableN',
	'variantOf',
	'replacedBy'
] as const;

function listChange(from: readonly unknown[], to: readonly unknown[]) {
	if (from.length === to.length && from.every((v, i) => v === to[i])) return null;
	return {
		from,
		to,
		added: to.filter((v) => !from.includes(v)),
		removed: from.filter((v) => !to.includes(v))
	};
}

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

	for (const field of LISTS) {
		const change = listChange(before?.[field] ?? [], after[field] ?? []);
		if (change) out.push({ field, ...change } as FieldChange);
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
