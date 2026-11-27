import { canonicalWord, wordProblems, type Status, type Word } from '../../words.ts';
import { proposalOf, type Proposal } from '../../editorial/diff.ts';

export {
	diffProposal,
	PROPOSAL_FIELDS,
	proposalOf,
	sameProposal,
	type DiffChange,
	type FieldDiff,
	type Proposal,
	type SplitProposal
} from '../../editorial/diff.ts';

const OMITTED = new Set(['id', 'status', 'review']);

/** The proposal as a Word with `status` and `review`, for the entries layer to check and write. */
export const wordOf = (p: Proposal, status: Status, review: Word['review']) =>
	({ ...p, status, ...(review ? { review } : {}) }) as Omit<Word, 'id'>;

/**
 * A proposal from untrusted input, in canonical order, and what is wrong with it alone.
 * `replacedBy` is only an editor's, when rejecting an entry.
 */
export function readProposal(
	value: unknown,
	options: { replacedBy?: boolean } = {}
): { proposal: Proposal; problems: string[] } {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return { proposal: value as Proposal, problems: ['not an object'] };
	}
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

