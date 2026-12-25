import type { SessionUser } from '../../session.ts';
import { canonicalWord, type Word } from '../../words.ts';
import { getEntry, planEntryChanges, type Change, type Entry, type EntryPlan } from '../entries.ts';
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
	type Options
} from './common.ts';
import {
	judged,
	proposalOf,
	readProposal,
	sameProposal,
	type Proposal,
	type SplitProposal,
	type Verdict
} from './proposal.ts';
import { insertSuggestion, liveSuggestionOn, nextSuggestionId } from './suggestions.ts';

// An editor's own change to an entry, without a suggestion. On an entry another editor has
// confirmed, by anyone but the owner, it is filed as a suggestion by that editor, accepted by them
// and waiting for a second editor (state `pending`), and applied by `agree` like any other.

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
	verdict: Verdict;
	change: Change;
}

const applied = (plan: EntryPlan) => {
	const { id, version, intoId } = plan.changed[0];
	return {
		events: plan.events,
		statements: plan.statements,
		result: {
			state: 'applied' as const,
			id,
			version,
			...(intoId !== undefined ? { into: intoId } : {})
		}
	};
};

/** The entry, at the version the editor is looking at. */
async function lookedAt(db: D1Database, id: number, version: number): Promise<Entry> {
	const entry = await getEntry(db, id);
	if (!entry) throw new EditorialError('not-found', [`entry ${id}`]);
	if (entry.version !== version) {
		throw new EditorialError('stale', [
			`entry ${id} is at version ${entry.version}, not ${version}`
		]);
	}
	return entry;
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
				const entry = await lookedAt(db, id, base.version);
				const built = await build(entry, me, dateOf(nowOf(options)), reason);
				const plan = await planEntryChanges(db, [built.change]);
				if (!needsSecondEditor(entry.word, me)) return applied(plan);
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
								verdict: built.verdict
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

/**
 * Changes an entry's words at once, and says whether the editor confirms it so: without `confirm`
 * they take back what they had said of it. A rejected entry edited this way comes back. What the
 * proposal does not say, the entry keeps (`readProposal`).
 */
export function editEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase & { proposal: unknown; confirm: boolean },
	options: Options = {}
): Promise<Direct> {
	return direct(
		db,
		user,
		id,
		'edit-entry',
		input,
		(entry, me, date, reason) => {
			const before = proposalOf(entry.word);
			const proposal = checked(input.proposal, '', entry.word);
			const verdict = input.confirm ? 'checked' : 'unchecked';
			const doc = judged(proposal, entry.word, verdict, [me.id], date);
			const stands =
				doc.status === entry.word.status &&
				JSON.stringify(doc.reviews) === JSON.stringify(entry.word.reviews);
			if (sameProposal(before, proposal) && stands) {
				throw new EditorialError('unchanged', ['the entry is already so']);
			}
			return {
				kind: 'edit',
				proposal,
				verdict,
				change: { type: 'word.edit', actor: me.id, id, doc, expectedVersion: entry.version, reason }
			};
		},
		options
	);
}

/**
 * Confirms an entry as it stands, once an editor: nothing else of it changes, so it waits for
 * nobody and needs no reason.
 */
export async function confirmEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: Pick<DirectBase, 'version'>,
	options: Options = {}
): Promise<Direct> {
	const { result } = await entryErrors(() =>
		transact<Direct>(
			db,
			async () => {
				const me = await acting(db, user);
				allow(can(me, 'edit-entry'), 'confirm');
				const { word, version } = await lookedAt(db, id, input.version);
				if (word.status === 'rejected') {
					throw new EditorialError('state', ['a rejected entry comes back by an edit']);
				}
				if (word.reviews?.some((r) => r.by === me.id && r.basis === 'reviewed')) {
					throw new EditorialError('unchanged', ['you have confirmed it']);
				}
				const date = dateOf(nowOf(options));
				const doc = judged(proposalOf(word), word, 'checked', [me.id], date);
				return applied(
					await planEntryChanges(db, [
						{ type: 'word.confirm', actor: me.id, id, doc, expectedVersion: version }
					])
				);
			},
			options
		)
	);
	return result;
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
			const verdict = 'rejected';
			const doc = judged(proposal, entry.word, verdict, [me.id], date);
			return {
				kind: 'edit',
				proposal,
				verdict,
				change: { type: 'word.edit', actor: me.id, id, doc, expectedVersion: entry.version, reason }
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
 * becomes a new one, each with some of the headwords and none in both. The editor confirms both.
 */
export function splitEntry(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: DirectBase & { keep: unknown; into: unknown },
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
			const parts = [checked(input.keep, 'keep: ', entry.word), checked(input.into, 'into: ')];
			const { variantOf } = entry.word;
			const lead = variantOf === undefined ? null : await getEntry(db, variantOf);
			const [keep, into] = lead ? parts.map(tiedTo(lead.word)) : parts;
			const both = keep.cyrillic.filter((c) => into.cyrillic.includes(c));
			if (both.length > 0) {
				throw new EditorialError('invalid', [`${both.join(', ')} is in both parts`]);
			}
			const verdict = 'checked';
			return {
				kind: 'split',
				proposal: { keep, into },
				verdict,
				change: {
					type: 'word.split',
					actor: me.id,
					id,
					doc: judged(keep, entry.word, verdict, [me.id], date),
					into: judged(into, null, verdict, [me.id], date),
					expectedVersion: entry.version,
					reason
				}
			};
		},
		options
	);
}
