import { isReasonCode, reason as reasonOf } from '../../content/reasons.ts';
import type { SessionUser } from '../../session.ts';
import { getEntry, planEntryChanges } from '../entries.ts';
import { transact, type EventDraft, type StoredEvent } from '../events.ts';
import { can, needsSecondEditor } from '../policy.ts';
import {
	acting,
	allow,
	dateOf,
	EditorialError,
	entryErrors,
	LIMITS,
	nowOf,
	person,
	stillEditor,
	text,
	type Options
} from './common.ts';
import { allowWords, planAccepted } from './definitions.ts';
import {
	changeFor,
	loadSuggestion,
	updateSuggestion,
	type State,
	type Suggestion
} from './suggestions.ts';

/** A reviewer's endorsement: an open suggestion, not their own, is marked proposed. */
export async function markProposed(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: { words?: string | null } = {},
	options: Options = {}
): Promise<Suggestion> {
	const words = text(input.words, LIMITS.words, 'words');
	await transact(
		db,
		async () => {
			const me = await acting(db, user);
			const s = await loadSuggestion(db, id);
			allow(can(me, 'mark-proposed', { owner: s.actor }), 'mark it proposed');
			if (s.state !== 'open') throw new EditorialError('state', [`suggestion ${id} is ${s.state}`]);
			if (s.kind === 'definition') await allowWords(db, s, words);
			return {
				events: [
					{
						actor: me.id,
						type: 'suggestion.propose',
						wordId: s.wordId,
						suggestionId: id,
						data: {},
						reason: words
					}
				],
				statements: (evs: StoredEvent[]) => [
					updateSuggestion(db, id, 'open', { state: 'proposed', updated_at: evs[0].at })
				]
			};
		},
		options
	);
	return loadSuggestion(db, id);
}

export interface AcceptInput {
	words?: string | null;
	/**
	 * The version of the entry, or of the definition, that the editor compared the proposal with.
	 * Defaults to the one it was written against; what has moved since is refused until the editor
	 * passes its current version, having looked again.
	 */
	version?: number;
}

export type Accepted =
	| { state: 'accepted'; suggestion: Suggestion; wordId: number }
	| { state: 'pending'; suggestion: Suggestion };

const stale = (wordId: number, now: number, against: number) =>
	new EditorialError('stale', [
		`entry ${wordId} is at version ${now}, and this was compared with version ${against}`
	]);

/**
 * An editor accepts an open or proposed suggestion, and so confirms the entry it makes: the
 * proposal is applied in the batch that records the acceptance. A change by anyone but the owner
 * to an entry that another editor has confirmed is not applied yet: the suggestion becomes
 * `pending`, waiting for a second editor (`agree`). One of a definition is always applied, and says
 * nothing of the entry.
 */
export async function accept(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: AcceptInput = {},
	options: Options = {}
): Promise<Accepted> {
	const words = text(input.words, LIMITS.words, 'words');
	const { result } = await entryErrors(() =>
		transact<number | null>(
			db,
			async () => {
				const me = await acting(db, user);
				allow(can(me, 'decide'), 'accept');
				const s = await loadSuggestion(db, id);
				if (s.state === 'pending') {
					throw new EditorialError('state', [`suggestion ${id} is waiting for a second editor`]);
				}
				if (s.state !== 'open' && s.state !== 'proposed') {
					throw new EditorialError('state', [`suggestion ${id} is ${s.state}`]);
				}
				if (s.kind === 'definition') {
					return planAccepted(db, me, s, { words, version: input.version });
				}
				const at = nowOf(options);
				const decided = { ...s, decision: words };
				const entry = s.kind === 'new' ? null : await getEntry(db, s.wordId!);
				if (s.kind !== 'new') {
					if (!entry) throw new EditorialError('not-found', [`entry ${s.wordId}`]);
					const version = input.version ?? s.baseVersion!;
					if (entry.version !== version) throw stale(entry.word.id, entry.version, version);
				}
				const verdict = 'checked';
				const plan = await planEntryChanges(db, [
					changeFor(decided, entry, { actor: me.id, verdict, by: [me.id], date: dateOf(at) })
				]);
				const set = { decided_by: me.id, decision: words, verdict };
				if (entry && needsSecondEditor(entry.word, me)) {
					return {
						events: [
							{
								actor: me.id,
								type: 'suggestion.accept',
								wordId: s.wordId,
								suggestionId: id,
								data: { pending: true, version: entry.version },
								reason: words
							}
						] satisfies EventDraft[],
						statements: (evs: StoredEvent[]) => [
							updateSuggestion(db, id, s.state, {
								...set,
								state: 'pending',
								base_version: entry.version,
								decided_at: evs[0].at,
								updated_at: evs[0].at
							})
						],
						result: null
					};
				}
				const wordId = plan.changed[0].id;
				const n = plan.events.length;
				return {
					events: [
						...plan.events,
						{
							actor: me.id,
							type: 'suggestion.accept',
							wordId,
							suggestionId: id,
							data: {},
							reason: words
						}
					] satisfies EventDraft[],
					statements: (evs: StoredEvent[]) => [
						...plan.statements(evs.slice(0, n)),
						updateSuggestion(db, id, s.state, {
							...set,
							state: 'accepted',
							word_id: wordId,
							decided_at: evs[n].at,
							updated_at: evs[n].at
						})
					],
					result: wordId
				};
			},
			options
		)
	);
	const suggestion = await loadSuggestion(db, id);
	return result === null
		? { state: 'pending', suggestion }
		: { state: 'accepted', suggestion, wordId: result };
}

/**
 * A second editor agrees to a pending acceptance, and it is applied with the first editor's
 * verdict, which is now both editors', the agreement recorded as `second_by`. The second is anyone
 * at editor or above but the first; the first must still be an editor, and the entry still at the
 * version the first accepted against.
 */
export async function agree(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: { words?: string | null } = {},
	options: Options = {}
): Promise<{ suggestion: Suggestion; wordId: number }> {
	const words = text(input.words, LIMITS.words, 'words');
	const { result } = await entryErrors(() =>
		transact(
			db,
			async () => {
				const me = await acting(db, user);
				const s = await loadSuggestion(db, id);
				if (s.state !== 'pending') {
					throw new EditorialError('state', [`suggestion ${id} is ${s.state}, not pending`]);
				}
				if (s.decidedBy === me.id) {
					throw new EditorialError('same-editor', ['a second editor must be someone else']);
				}
				allow(can(me, 'second', { first: s.decidedBy! }), 'agree as the second editor');
				// The author agreeing would leave the change with one editor's judgment besides theirs.
				if (s.actor === me.id) {
					throw new EditorialError('same-editor', [
						'a second editor is not the suggestion’s author'
					]);
				}
				if (!stillEditor(await person(db, s.decidedBy!))) {
					throw new EditorialError('state', [
						`contributor ${s.decidedBy}, who accepted it, is no longer an editor: reject it`
					]);
				}
				const entry = await getEntry(db, s.wordId!);
				if (!entry) throw new EditorialError('not-found', [`entry ${s.wordId}`]);
				if (entry.version !== s.baseVersion) {
					throw stale(entry.word.id, entry.version, s.baseVersion!);
				}
				const verdict = s.verdict!;
				const plan = await planEntryChanges(db, [
					changeFor(s, entry, {
						actor: me.id,
						verdict,
						// To a change the first does not vouch for, the second adds no word of their own.
						by: verdict === 'unchecked' ? [s.decidedBy!] : [s.decidedBy!, me.id],
						date: dateOf(nowOf(options))
					})
				]);
				const n = plan.events.length;
				return {
					events: [
						...plan.events,
						{
							actor: me.id,
							type: 'suggestion.accept',
							wordId: s.wordId,
							suggestionId: id,
							data: { second: true },
							reason: words
						}
					] satisfies EventDraft[],
					statements: (evs: StoredEvent[]) => [
						...plan.statements(evs.slice(0, n)),
						updateSuggestion(db, id, 'pending', {
							state: 'accepted',
							second_by: me.id,
							updated_at: evs[n].at
						})
					],
					result: s.wordId!
				};
			},
			options
		)
	);
	return { suggestion: await loadSuggestion(db, id), wordId: result };
}

export interface RejectInput {
	code: string;
	words?: string | null;
}

/**
 * Rejects an undecided suggestion with a reason code and, for `other`, the decider's words. An
 * editor may use any code; a reviewer only those reasons.ts allows them, and not on one waiting
 * for a second editor. Nobody rejects their own: they withdraw it.
 */
export async function reject(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	input: RejectInput,
	options: Options = {}
): Promise<Suggestion> {
	if (!isReasonCode(input.code)) throw new EditorialError('invalid', ['unknown reason code']);
	const code = input.code;
	const words = text(input.words, LIMITS.words, 'words');
	if (code === 'other' && words === null) {
		throw new EditorialError('invalid', ['the reason "other" needs words']);
	}
	await transact(
		db,
		async () => {
			const me = await acting(db, user);
			const s = await loadSuggestion(db, id);
			const live: State[] = ['open', 'proposed', 'pending'];
			if (!live.includes(s.state)) {
				throw new EditorialError('state', [`suggestion ${id} is ${s.state}`]);
			}
			if (s.actor === me.id) {
				throw new EditorialError('forbidden', ['withdraw your own suggestion instead']);
			}
			if (!can(me, 'decide')) {
				allow(can(me, 'reject-spam'), 'reject');
				if (!reasonOf(code).reviewer) {
					throw new EditorialError('forbidden', [`a reviewer may not reject as ${code}`]);
				}
				if (s.state === 'pending') {
					throw new EditorialError('forbidden', ['an editor has accepted it']);
				}
			}
			if (s.kind === 'definition') await allowWords(db, s, words);
			return {
				events: [
					{
						actor: me.id,
						type: 'suggestion.reject',
						wordId: s.wordId,
						suggestionId: id,
						data: { code },
						reason: words
					}
				],
				statements: (evs: StoredEvent[]) => [
					updateSuggestion(db, id, s.state, {
						state: 'rejected',
						reason_code: code,
						decided_by: me.id,
						decided_at: evs[0].at,
						decision: words,
						updated_at: evs[0].at
					})
				]
			};
		},
		options
	);
	return loadSuggestion(db, id);
}
