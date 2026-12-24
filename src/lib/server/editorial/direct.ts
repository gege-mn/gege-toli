import type { SessionUser } from '../../session.ts';
import { canonicalWord, type Status, type Word } from '../../words.ts';
import { getEntry, planEntryChanges, type Change, type Entry } from '../entries.ts';
import { transact, type EventDraft, type StoredEvent } from '../events.ts';
import { can, needsSecondEditor, type Action } from '../policy.ts';
import {
	acting,
	allow,
	dateOf,
	EditorialError,
	entryErrors,
	LIMITS,
	nowOf,
	required,
	reviewFor,
	type Options
} from './common.ts';
import {
	proposalOf,
	readProposal,
	sameProposal,
	wordOf,
	type Proposal,
	type SplitProposal
} from './proposal.ts';
import { insertSuggestion, liveSuggestionOn, nextSuggestionId } from './suggestions.ts';

// An editor's own change to an entry, without a suggestion. On a ruled entry, by anyone but the
// owner, it is filed as a suggestion by that editor, accepted by them and waiting for a second
// editor (state `pending`), and applied by `agree` like any other.

export type Direct =
	| { state: 'applied'; id: number; version: number; into?: number }
	| { state: 'pending'; suggestionId: number };

export interface DirectBase {
	/** Why: required, kept as the event's reason. */
	reason: string;
	/** The entry's version the editor is looking at. */
	version: number;
}

interface Built {
	kind: 'edit' | 'split';
	proposal: Proposal | SplitProposal;
	status: Status;
	change: Change;
}

async function direct(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	action: Extract<Action, 'edit-entry' | 'split-entry'>,
	base: DirectBase,
	build: (entry: Entry, me: SessionUser, date: string, reason: string) => Built | Promise<Built>,
	options: Options
): Promise<Direct> {
	const reason = required(base.reason, LIMITS.words, 'reason');
	const { result } = await entryErrors(() =>
		transact<Direct>(
			db,
			async () => {
				const me = await acting(db, user);
				allow(can(me, action), action);
				const entry = await getEntry(db, id);
				if (!entry) throw new EditorialError('not-found', [`entry ${id}`]);
				if (entry.version !== base.version) {
					throw new EditorialError('stale', [
						`entry ${id} is at version ${entry.version}, not ${base.version}`
					]);
				}
				const built = await build(entry, me, dateOf(nowOf(options)), reason);
				const plan = await planEntryChanges(db, [built.change]);
				if (!needsSecondEditor(entry.word.status, me)) {
					const c = plan.changed[0];
					return {
						events: plan.events,
						statements: plan.statements,
						result: {
							state: 'applied',
							id: c.id,
							version: c.version,
							...(c.intoId !== undefined ? { into: c.intoId } : {})
						}
					};
				}
				const open = await liveSuggestionOn(db, me.id, id);
				if (open) {
					throw new EditorialError('duplicate', [`suggestion ${open.id} on this entry is open`]);
				}
				const sid = await nextSuggestionId(db);
				const common = { actor: me.id, wordId: id, suggestionId: sid, reason };
				const events: EventDraft[] = [
					{
						...common,
						type: 'suggestion.open',
						data: { kind: built.kind, proposal: built.proposal, version: entry.version }
					},
					{ ...common, type: 'suggestion.accept', data: { pending: true, version: entry.version } }
				];
				return {
					events,
					statements: (evs: StoredEvent[]) => [
						insertSuggestion(
							db,
							{
								id: sid,
								kind: built.kind,
								actor: me.id,
								word_id: id,
								base_version: entry.version,
								proposal: JSON.stringify(built.proposal),
								state: 'pending',
								decided_by: me.id,
								decided_at: evs[1].at,
								decision: reason,
								accept_status: built.status
							},
							evs[0].at
						)
					],
					result: { state: 'pending', suggestionId: sid }
				};
			},
			options
		)
	);
	return result;
}

const checked = (value: unknown, label = '', entry?: Word) => {
	const { proposal, problems } = readProposal(value, { entry });
	if (problems.length > 0)
		throw new EditorialError(
			'invalid',
			problems.map((p) => label + p)
		);
	return proposal;
};

export type EditStatus = 'ruled' | 'proposed' | 'unreviewed';
const EDIT_STATUSES: readonly string[] = ['ruled', 'proposed', 'unreviewed'];

/**
 * Changes an entry's words and status at once. The editor's review is recorded unless it is
 * left unreviewed. A rejected entry edited this way comes back. What the proposal does not say,
 * the entry keeps (`readProposal`).
 */
export function editEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase & { proposal: unknown; status: EditStatus },
	options: Options = {}
): Promise<Direct> {
	return direct(
		db,
		user,
		id,
		'edit-entry',
		input,
		(entry, me, date, reason) => {
			if (!EDIT_STATUSES.includes(input.status)) {
				throw new EditorialError('invalid', ['the status is ruled, proposed or unreviewed']);
			}
			const before = proposalOf(entry.word);
			const proposal = checked(input.proposal, '', entry.word);
			if (sameProposal(before, proposal) && entry.word.status === input.status) {
				throw new EditorialError('unchanged', ['the entry is already so']);
			}
			return {
				kind: 'edit',
				proposal,
				status: input.status,
				change: {
					type: 'word.edit',
					actor: me.id,
					id,
					doc: wordOf(proposal, input.status, reviewFor(input.status, me.id, date)),
					expectedVersion: entry.version,
					reason
				}
			};
		},
		options
	);
}

/** Rules an entry as it stands. */
export function ruleEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase,
	options: Options = {}
): Promise<Direct> {
	return direct(
		db,
		user,
		id,
		'edit-entry',
		input,
		(entry, me, date, reason) => {
			if (entry.word.status === 'ruled') throw new EditorialError('unchanged', ['already ruled']);
			if (entry.word.status === 'rejected') {
				throw new EditorialError('state', ['a rejected entry comes back by an edit, not a ruling']);
			}
			const proposal = proposalOf(entry.word);
			return {
				kind: 'edit',
				proposal,
				status: 'ruled',
				change: {
					type: 'word.edit',
					actor: me.id,
					id,
					doc: wordOf(proposal, 'ruled', reviewFor('ruled', me.id, date)),
					expectedVersion: entry.version,
					reason
				}
			};
		},
		options
	);
}

/** Rejects an entry, pointing to the one that replaces it when there is one. */
export function rejectEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase & { replacedBy?: number | null },
	options: Options = {}
): Promise<Direct> {
	return direct(
		db,
		user,
		id,
		'edit-entry',
		input,
		(entry, me, date, reason) => {
			const replacedBy = input.replacedBy ?? undefined;
			if (replacedBy !== undefined && !(Number.isInteger(replacedBy) && replacedBy >= 1)) {
				throw new EditorialError('invalid', ['replacedBy is not an entry number']);
			}
			if (entry.word.status === 'rejected' && entry.word.replacedBy === replacedBy) {
				throw new EditorialError('unchanged', ['already rejected']);
			}
			const rest = proposalOf(entry.word);
			delete rest.replacedBy;
			const proposal: Proposal = replacedBy !== undefined ? { ...rest, replacedBy } : rest;
			return {
				kind: 'edit',
				proposal,
				status: 'rejected',
				change: {
					type: 'word.edit',
					actor: me.id,
					id,
					doc: wordOf(proposal, 'rejected', reviewFor('rejected', me.id, date)),
					expectedVersion: entry.version,
					reason
				}
			};
		},
		options
	);
}

/** A part of another spelling of `lead` is one itself while the two share a Cyrillic spelling. */
const tiedTo = (lead: Word) => (part: Proposal) =>
	proposalOf(
		canonicalWord({
			...(part as Word),
			variantOf: lead.cyrillic.some((c) => part.cyrillic.includes(c)) ? lead.id : undefined
		})
	);

/**
 * Splits an entry with several Cyrillic headwords in two: `keep` stays in the entry, `into`
 * becomes a new one, each with some of the headwords and none in both. Both take `status`,
 * by default the entry's.
 */
export function splitEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase & { keep: unknown; into: unknown; status?: EditStatus },
	options: Options = {}
): Promise<Direct> {
	return direct(
		db,
		user,
		id,
		'split-entry',
		input,
		async (entry, me, date, reason) => {
			if (entry.word.status === 'rejected') {
				throw new EditorialError('state', ['a rejected entry is not split']);
			}
			if (entry.word.cyrillic.length < 2) {
				throw new EditorialError('state', ['one Cyrillic headword: nothing to split']);
			}
			const status = input.status ?? entry.word.status;
			if (!EDIT_STATUSES.includes(status)) {
				throw new EditorialError('invalid', ['the status is ruled, proposed or unreviewed']);
			}
			const parts = [checked(input.keep, 'keep: ', entry.word), checked(input.into, 'into: ')];
			const { variantOf } = entry.word;
			const lead = variantOf === undefined ? null : await getEntry(db, variantOf);
			const [keep, into] = lead ? parts.map(tiedTo(lead.word)) : parts;
			const both = keep.cyrillic.filter((c) => into.cyrillic.includes(c));
			if (both.length > 0) {
				throw new EditorialError('invalid', [`${both.join(', ')} is in both parts`]);
			}
			const review = reviewFor(status, me.id, date);
			return {
				kind: 'split',
				proposal: { keep, into },
				status,
				change: {
					type: 'word.split',
					actor: me.id,
					id,
					doc: wordOf(keep, status, review),
					into: wordOf(into, status, review),
					expectedVersion: entry.version,
					reason
				}
			};
		},
		options
	);
}
