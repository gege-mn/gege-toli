import { lies, type Lies } from './within.ts';
import { FIELDS, type Names, type Origin, type Pos, type Review, type Word } from './words.ts';

type Misspelling = NonNullable<Word['misspellings']>[number];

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
	| ({ field: 'pos' } & Lists<Pos>)
	| ({ field: 'names' } & Lists<Names>)
	| ({ field: 'within' } & Lists<Lies>)
	| ({ field: 'origin' } & Lists<Origin>)
	| { field: 'misspellings'; added: Misspelling[]; removed: Misspelling[] }
	| ({ field: 'reviews' } & Lists<Review>)
	| {
			field: (typeof SCALARS)[number];
			from?: string | number | boolean;
			to?: string | number | boolean;
	  };

export type Field = FieldChange['field'];

/** The order changes are listed in: the entry's own field order, its spelling first. */
const DIFF_FIELDS: readonly string[] = ['bichig', 'roman', ...FIELDS];

const LISTS = ['cyrillic', 'short', 'pos', 'names', 'origin'] as const;
const SCALARS = [
	'lang',
	'en',
	'kind',
	'code',
	'bearers',
	'status',
	'unstableN',
	'variantOf',
	'replacedBy'
] as const;

/** `keyOf` tells one value from another. */
function listChange<T>(
	from: readonly T[],
	to: readonly T[],
	keyOf: (value: T) => unknown = (value) => value
) {
	const [was, now] = [from.map(keyOf), to.map(keyOf)];
	if (was.length === now.length && was.every((v, i) => v === now[i])) return null;
	return {
		from,
		to,
		added: to.filter((_, i) => !was.includes(now[i])),
		removed: from.filter((_, i) => !now.includes(was[i]))
	};
}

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
		const change = listChange<unknown>(before?.[field] ?? [], after[field] ?? []);
		if (change) out.push({ field, ...change } as FieldChange);
	}
	const within = listChange(lies(before?.within), lies(after.within), (l) =>
		[l.name, l.place].join()
	);
	if (within) out.push({ field: 'within', ...within } as FieldChange);
	const reviews = listChange(before?.reviews ?? [], after.reviews ?? [], (r) =>
		[r.by, r.date, r.basis].join()
	);
	if (reviews) out.push({ field: 'reviews', ...reviews } as FieldChange);

	const old = before?.misspellings ?? [];
	const now = after.misspellings ?? [];
	const added = now.filter((m) => !old.some((o) => o.bichig === m.bichig));
	const removed = old.filter((o) => !now.some((m) => m.bichig === o.bichig));
	if (added.length > 0 || removed.length > 0) out.push({ field: 'misspellings', added, removed });

	for (const field of SCALARS) {
		const from = before?.[field];
		const to = after[field];
		if (from !== to) out.push({ field, from, to });
	}

	return out.sort((a, b) => DIFF_FIELDS.indexOf(a.field) - DIFF_FIELDS.indexOf(b.field));
}
