import type { DefinitionProposal } from '../definitions.ts';
import { onEarth } from '../names.ts';
import { lies, placesOf, type Lies } from '../within.ts';
import { canonicalWord, FIELDS, type Names, type Origin, type Pos, type Word } from '../words.ts';

/** What a suggestion proposes: the entry's words, without its number and where it stands. */
export type Proposal = Omit<Word, 'id' | 'status' | 'reviews'>;

/** A split, as a pending editor's action keeps it: what stays, and the new entry. */
export interface SplitProposal {
	keep: Proposal;
	into: Proposal;
}

type Spelled = Pick<Proposal, 'bichig' | 'roman' | 'cyrillic'>;

/**
 * The word a suggestion is about: what it proposes, of a split what the entry keeps, and of a
 * meaning, which does not say its own word, the entry's (`entry`).
 */
export const subjectOf = <T extends Spelled = Proposal>(
	{ proposal }: { proposal: Proposal | SplitProposal | DefinitionProposal },
	entry?: T | null
): Proposal | T => ('senses' in proposal ? entry! : 'keep' in proposal ? proposal.keep : proposal);

const PROPOSAL_FIELDS = FIELDS.filter(
	(f): f is Exclude<typeof f, 'id' | 'status' | 'reviews'> =>
		f !== 'id' && f !== 'status' && f !== 'reviews'
);

/** The entry's proposal: what a suggestion against it starts from. */
export function proposalOf(word: Word): Proposal {
	const out = { ...word } as Partial<Word>;
	delete out.id;
	delete out.status;
	delete out.reviews;
	return out as Proposal;
}

/**
 * `p` with what no form shows as the entry has it, so that no change loses or moves it: what the
 * name names after the first kind, a country's code, the places a place lies in, a person's
 * name's origin and bearers, the leading spelling. What a word that names what `p` does cannot
 * have is left out: only an entry of several places, by its number `id`, lies within itself.
 */
export function keepUnshown(p: Proposal, entry: Proposal & { id?: number }): Proposal {
	const names = p.names?.length === 1 && p.names[0] === entry.names?.[0] ? entry.names : p.names;
	const person = names?.[0] === 'person';
	const several = (names?.length ?? 0) > 1;
	const within = names?.filter(onEarth).flatMap((name) => {
		// Said to be something else, a place still lies where it did.
		const known = entry.names?.includes(name)
			? (entry.within?.[name] ?? [])
			: placesOf(entry.within).sort((a, b) => a - b);
		const places = known.filter((place) => several || place !== entry.id);
		return places.length > 0 ? [[name, places] as const] : [];
	});
	return canonicalWord({
		...p,
		names,
		code: names?.includes('country') ? entry.code : undefined,
		within: within?.length ? Object.fromEntries(within) : undefined,
		origin: person ? entry.origin : undefined,
		bearers: person ? entry.bearers : undefined,
		variantOf: entry.variantOf
	} as Word);
}

type Misspelling = NonNullable<Word['misspellings']>[number];

/**
 * Whether two proposals are the same words. The romanization is not compared: each spells its
 * bichig, and two romanizations of one bichig are one spelling.
 */
export function sameProposal(a: Proposal, b: Proposal): boolean {
	const compared = (p: Proposal) =>
		JSON.stringify(
			PROPOSAL_FIELDS.map((f) =>
				f === 'roman' ? null : f === 'misspellings' ? p[f]?.map((m) => m.bichig) : p[f]
			)
		);
	return compared(a) === compared(b);
}

export type DiffChange = 'same' | 'changed' | 'added' | 'removed';

interface Lists<T> {
	change: DiffChange;
	before: T[];
	after: T[];
	added: T[];
	removed: T[];
}

export type FieldDiff =
	| {
			field:
				| 'lang'
				| 'bichig'
				| 'roman'
				| 'en'
				| 'kind'
				| 'code'
				| 'bearers'
				| 'unstableN'
				| 'variantOf'
				| 'replacedBy';
			change: DiffChange;
			before?: string | number | boolean;
			after?: string | number | boolean;
	  }
	| ({ field: 'cyrillic' | 'short' } & Lists<string>)
	| ({ field: 'pos' } & Lists<Pos>)
	| ({ field: 'names' } & Lists<Names>)
	| ({ field: 'within' } & Lists<Lies>)
	| ({ field: 'origin' } & Lists<Origin>)
	| ({ field: 'misspellings' } & Lists<Misspelling>);

/** The spelling as the entry has it, or as the suggestion does, with its romanization. */
export function spellingIn(diff: readonly FieldDiff[], side: 'before' | 'after') {
	const held = (field: 'bichig' | 'roman') => {
		const d = diff.find((d) => d.field === field);
		return d && !('added' in d) ? String(d[side] ?? '') : '';
	};
	return { bichig: held('bichig'), roman: held('roman') };
}

const changeOf = (had: boolean, has: boolean, same: boolean): DiffChange =>
	!had ? 'added' : !has ? 'removed' : same ? 'same' : 'changed';

/** What tells one item of a list from another: a misspelling by its script, a place by both. */
const keyOf = (item: unknown) => {
	if (typeof item !== 'object' || item === null) return item;
	return 'place' in item
		? [(item as Lies).name, (item as Lies).place].join()
		: (item as Misspelling).bichig;
};

/** A field's value to compare, where a place lies as a list. */
const valueOf = (p: Partial<Proposal>, field: keyof Proposal): unknown =>
	field === 'within' && p.within ? lies(p.within) : p[field];

/**
 * Field by field, what the proposal changes in the entry (`before`, null for a new entry), in
 * the canonical field order. Fields neither has are left out. Lists say what was added and
 * removed; the Cyrillic list is ordered (the first is the headword), so a reordering is a change.
 */
export function diffProposal(before: Proposal | null, after: Proposal): FieldDiff[] {
	const b: Partial<Proposal> = before ?? {};
	const out: FieldDiff[] = [];
	for (const field of PROPOSAL_FIELDS) {
		const x = valueOf(b, field);
		const y = valueOf(after, field);
		if (x === undefined && y === undefined) continue;
		if (Array.isArray(x) || Array.isArray(y)) {
			const was = (x as unknown[] | undefined) ?? [];
			const now = (y as unknown[] | undefined) ?? [];
			const [wasKeys, nowKeys] = [was.map(keyOf), now.map(keyOf)];
			const same = was.length === now.length && wasKeys.every((k, i) => k === nowKeys[i]);
			out.push({
				field,
				change: changeOf(x !== undefined, y !== undefined, same),
				before: was,
				after: now,
				added: now.filter((_, i) => !wasKeys.includes(nowKeys[i])),
				removed: was.filter((_, i) => !nowKeys.includes(wasKeys[i]))
			} as FieldDiff);
		} else {
			const same = field === 'roman' ? b.bichig === after.bichig : x === y;
			out.push({
				field,
				change: changeOf(x !== undefined, y !== undefined, same),
				...(x !== undefined ? { before: x } : {}),
				...(y !== undefined ? { after: y } : {})
			} as FieldDiff);
		}
	}
	return out;
}
