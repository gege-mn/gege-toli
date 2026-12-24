import { canonicalWord, wordProblems, type Status, type Word } from '../../words.ts';
import { keepUnshown, proposalOf, type Proposal } from '../../editorial/diff.ts';
import { EditorialError, LIMITS } from './common.ts';

export {
	diffProposal,
	keepUnshown,
	proposalOf,
	sameProposal,
	type DiffChange,
	type FieldDiff,
	type Proposal,
	type SplitProposal
} from '../../editorial/diff.ts';

const OMITTED = new Set(['id', 'status', 'review']);

/**
 * The proposal as a Word with `status` and `review`, for the entries layer to check and write. A
 * rejected word is no other spelling of anything.
 */
export const wordOf = (p: Proposal, status: Status, review: Word['review']) =>
	({
		...p,
		status,
		...(status === 'rejected' ? { variantOf: undefined } : {}),
		...(review ? { review } : {})
	}) as Omit<Word, 'id'>;

const chars = (v: unknown) => (typeof v === 'string' ? [...v].length : 0);

/** What in an untrusted proposal is over the size limits; the rest is for `wordProblems`. */
export function sizeProblems(value: Record<string, unknown>): string[] {
	const out: string[] = [];
	const over = (what: string, v: unknown, max: number) => {
		if (chars(v) > max) out.push(`${what} is over ${max} characters`);
	};
	over('bichig', value.bichig, LIMITS.bichig);
	over('roman', value.roman, LIMITS.roman);
	const list = (field: string, items: string, count: number, max: number) => {
		const v = value[field];
		if (!Array.isArray(v)) return;
		if (v.length > count) out.push(`over ${count} ${items}`);
		else v.forEach((c, i) => over(`${field} ${i + 1}`, c, max));
	};
	list('cyrillic', 'Cyrillic forms', LIMITS.cyrillicForms, LIMITS.cyrillic);
	list('short', 'abbreviations', LIMITS.shortForms, LIMITS.short);
	over('en', value.en, LIMITS.en);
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
 * refused at once (`too-large`), before anything else reads it. Of the `entry` it changes it
 * keeps what no form shows, and `names`, `short` and `en` where it does not say them at all:
 * said as undefined, they are taken away.
 */
export function readProposal(
	value: unknown,
	options: { replacedBy?: boolean; entry?: Proposal & { id?: number } } = {}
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
	const { names, short, en } = options.entry ?? {};
	const raw: Record<string, unknown> = { names, short, en, ...value };
	for (const key of OMITTED) delete raw[key];
	if ('replacedBy' in raw && !options.replacedBy) {
		problems.push('a proposal does not set replacedBy');
		delete raw.replacedBy;
	}
	const read = proposalOf(canonicalWord(raw as unknown as Word));
	const { replacedBy, ...rest } = read;
	problems.push(...wordProblems({ id: 1, ...rest, status: 'unreviewed' }));
	if (replacedBy !== undefined && !(Number.isInteger(replacedBy) && replacedBy >= 1)) {
		problems.push('replacedBy is not an entry number');
	}
	const proposal = options.entry && problems.length === 0 ? keepUnshown(read, options.entry) : read;
	return { proposal, problems };
}
