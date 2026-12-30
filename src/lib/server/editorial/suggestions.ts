import { atLeast, type SessionUser } from '../../session.ts';
import type { DefinitionProposal, Sense } from '../../definitions.ts';
import type { Status, Word } from '../../words.ts';
import { all, first, page, prepare, type Page, type Value } from '../db.ts';
import { definitionAt, latestDefinition } from '../definitions.ts';
import { getEntry, planEntryChanges, type Change, type Entry } from '../entries.ts';
import { eventsBySuggestion, transact, typesIn, WORD_EVENTS, type StoredEvent } from '../events.ts';
import { can } from '../policy.ts';
import {
	acting,
	allow,
	EditorialError,
	entryErrors,
	limited,
	LIMITS,
	text,
	type Options
} from './common.ts';
import {
	diffProposal,
	judged,
	keepUnshown,
	proposalOf,
	readProposal,
	sameProposal,
	type FieldDiff,
	type Proposal,
	type SplitProposal,
	type Verdict
} from './proposal.ts';

export const STATES = ['open', 'proposed', 'pending', 'accepted', 'rejected', 'withdrawn'] as const;
export type State = (typeof STATES)[number];
/** Not yet decided: open, marked proposed by a reviewer, or accepted and waiting for a second editor. */
export const LIVE: readonly State[] = ['open', 'proposed', 'pending'];
/** All but `definition`, which is of what an entry means, are of the entry itself. */
export type Kind = 'new' | 'edit' | 'split' | 'definition';

export interface Suggestion {
	id: number;
	wordId: number | null;
	kind: Kind;
	actor: number;
	/** The version it was written against: the entry's, or of a `definition` that definition's. */
	baseVersion: number | null;
	proposal: Proposal | SplitProposal | DefinitionProposal;
	evidence: string | null;
	comment: string | null;
	state: State;
	reasonCode: string | null;
	decidedBy: number | null;
	decidedAt: string | null;
	decision: string | null;
	/** What the editor who accepted it says of the entry once it is applied. */
	verdict: Verdict | null;
	secondBy: number | null;
	createdAt: string;
	updatedAt: string;
}

export interface SuggestionRow extends Record<string, unknown> {
	id: number;
	word_id: number | null;
	kind: string;
	actor: number;
	base_version: number | null;
	proposal: string;
	evidence: string | null;
	comment: string | null;
	state: string;
	reason_code: string | null;
	decided_by: number | null;
	decided_at: string | null;
	decision: string | null;
	verdict: string | null;
	second_by: number | null;
	created_at: string;
	updated_at: string;
}

export const SUGGESTION_COLUMNS = [
	'id',
	'word_id',
	'kind',
	'actor',
	'base_version',
	'proposal',
	'evidence',
	'comment',
	'state',
	'reason_code',
	'decided_by',
	'decided_at',
	'decision',
	'verdict',
	'second_by',
	'created_at',
	'updated_at'
] as const;

export const toSuggestion = (r: SuggestionRow): Suggestion => ({
	id: r.id,
	wordId: r.word_id,
	kind: r.kind as Kind,
	actor: r.actor,
	baseVersion: r.base_version,
	proposal: JSON.parse(r.proposal) as Suggestion['proposal'],
	evidence: r.evidence,
	comment: r.comment,
	state: r.state as State,
	reasonCode: r.reason_code,
	decidedBy: r.decided_by,
	decidedAt: r.decided_at,
	decision: r.decision,
	verdict: r.verdict as Verdict | null,
	secondBy: r.second_by,
	createdAt: r.created_at,
	updatedAt: r.updated_at
});

const SELECT = `SELECT ${SUGGESTION_COLUMNS.join(', ')} FROM suggestions`;

export async function loadSuggestion(db: D1Database, id: number): Promise<Suggestion> {
	const row = await first<SuggestionRow>(db, `${SELECT} WHERE id = ?`, id);
	if (!row) throw new EditorialError('not-found', [`suggestion ${id}`]);
	return toSuggestion(row);
}

export const nextSuggestionId = async (db: D1Database) =>
	((await first<{ n: number | null }>(db, 'SELECT MAX(id) AS n FROM suggestions'))?.n ?? 0) + 1;

export const IN_LIVE = `state IN (${LIVE.map((s) => `'${s}'`).join(', ')})`;

/** The person's suggestion on the entry itself that is not yet decided, if any. */
export const liveSuggestionOn = (db: D1Database, actor: number, wordId: number) =>
	first<{ id: number }>(
		db,
		`SELECT id FROM suggestions WHERE actor = ? AND word_id = ? AND kind <> 'definition'
		AND ${IN_LIVE} LIMIT 1`,
		actor,
		wordId
	);

/** The INSERT for a new suggestion row; unset columns are NULL. */
export function insertSuggestion(
	db: D1Database,
	row: Partial<SuggestionRow> & Pick<SuggestionRow, 'id' | 'kind' | 'actor' | 'proposal'>,
	at: string
): D1PreparedStatement {
	const full: Record<string, Value> = { state: 'open', created_at: at, updated_at: at };
	for (const [k, v] of Object.entries(row)) full[k] = v as Value;
	const cols = SUGGESTION_COLUMNS.filter((c) => full[c] !== undefined);
	return prepare(
		db,
		`INSERT INTO suggestions (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
		cols.map((c) => full[c])
	);
}

/** An UPDATE of one suggestion that holds only while it is still in `state`. */
export function updateSuggestion(
	db: D1Database,
	id: number,
	state: State,
	set: Partial<Record<(typeof SUGGESTION_COLUMNS)[number], Value>>
): D1PreparedStatement {
	const cols = Object.keys(set);
	return prepare(
		db,
		`UPDATE suggestions SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND state = ?`,
		[...cols.map((c) => set[c as keyof typeof set] as Value), id, state]
	);
}

/**
 * The entry change a suggestion makes when it is applied: the proposal with the `verdict` of the
 * editors `by`, against `entry` as it now stands, which keeps what no form shows.
 */
export function changeFor(
	s: Suggestion,
	entry: Entry | null,
	o: { actor: number; verdict: Verdict; by: readonly number[]; date: string }
): Change {
	const doc = (proposal: Proposal, before: Word | null) =>
		judged(proposal, before, o.verdict, o.by, o.date);
	const common = { actor: o.actor, reason: s.decision, suggestionId: s.id };
	if (s.kind === 'new') {
		return { ...common, type: 'word.create', doc: doc(s.proposal as Proposal, null) };
	}
	if (!entry) throw new Error(`suggestion ${s.id} has no entry`);
	const against = { id: entry.word.id, expectedVersion: entry.version };
	if (s.kind === 'split') {
		const { keep, into } = s.proposal as SplitProposal;
		return {
			...common,
			...against,
			type: 'word.split',
			doc: doc(keep, entry.word),
			into: doc(into, null)
		};
	}
	const proposal = keepUnshown(s.proposal as Proposal, entry.word);
	return { ...common, ...against, type: 'word.edit', doc: doc(proposal, entry.word) };
}

export interface OpenInput {
	/** The entry to change; absent or null for a new entry. */
	wordId?: number | null;
	/** The proposed Word without id, status and reviews; checked here, so it may come from a form. */
	proposal: unknown;
	evidence?: string | null;
	comment?: string | null;
}

/**
 * Opens a suggestion: a new entry, or a change to one. The proposal must pass the format's
 * checks and the rules across entries as if it were accepted, and differ from the entry; a person
 * has at most one undecided suggestion per entry, and per spelling for new entries.
 */
export async function openSuggestion(
	db: D1Database,
	user: SessionUser | null,
	input: OpenInput,
	options: Options = {}
): Promise<Suggestion> {
	const evidence = text(input.evidence, LIMITS.evidence, 'evidence');
	const comment = text(input.comment, LIMITS.comment, 'comment');
	const { proposal: asked, problems } = readProposal(input.proposal);
	if (problems.length > 0) throw new EditorialError('invalid', problems);
	// Counted once, outside the transaction, which runs again on a lost race.
	const who = await acting(db, user);
	allow(can(who, 'suggest'), 'suggest');
	await limited(db, 'suggest', who, options);
	const { result } = await entryErrors(() =>
		transact(
			db,
			async () => {
				const me = await acting(db, user);
				allow(can(me, 'suggest'), 'suggest');

				const wordId = input.wordId ?? null;
				let entry: Entry | null = null;
				let proposal = asked;
				if (wordId !== null) {
					entry = await getEntry(db, wordId);
					if (!entry) throw new EditorialError('not-found', [`entry ${wordId}`]);
					const before = proposalOf(entry.word);
					proposal = keepUnshown(asked, entry.word);
					// The same words still ask for something of a rejected entry: to bring it back.
					if (entry.word.status !== 'rejected' && sameProposal(before, proposal)) {
						throw new EditorialError('unchanged', ['the proposal is the entry as it stands']);
					}
					const open = await liveSuggestionOn(db, me.id, wordId);
					if (open) {
						throw new EditorialError('duplicate', [`suggestion ${open.id} on this entry is open`]);
					}
				} else {
					const open = await first<{ id: number }>(
						db,
						`SELECT id FROM suggestions WHERE actor = ? AND kind = 'new' AND ${IN_LIVE}
						AND json_extract(proposal, '$.bichig') = ? LIMIT 1`,
						me.id,
						proposal.bichig
					);
					if (open) {
						throw new EditorialError('duplicate', [`suggestion ${open.id} of this word is open`]);
					}
				}
				const doc = { ...proposal, status: 'unchecked' as const };
				await planEntryChanges(db, [
					entry
						? { type: 'word.edit', actor: me.id, id: entry.word.id, doc }
						: { type: 'word.create', actor: me.id, doc }
				]);

				const id = await nextSuggestionId(db);
				const kind: Kind = entry ? 'edit' : 'new';
				return {
					events: [
						{
							actor: me.id,
							type: 'suggestion.open',
							wordId,
							suggestionId: id,
							data: entry ? { kind, proposal, version: entry.version } : { kind, proposal }
						}
					],
					statements: (evs: StoredEvent[]) => [
						insertSuggestion(
							db,
							{
								id,
								kind,
								actor: me.id,
								word_id: wordId,
								base_version: entry?.version ?? null,
								proposal: JSON.stringify(proposal),
								evidence,
								comment
							},
							evs[0].at
						)
					],
					result: id
				};
			},
			options
		)
	);
	return loadSuggestion(db, result);
}

/**
 * Withdraws one's own suggestion while it is undecided. One waiting for a second editor is no
 * longer the author's to withdraw, unless the author is the editor who accepted it.
 */
export async function withdrawSuggestion(
	db: D1Database,
	user: SessionUser | null,
	id: number,
	options: Options = {}
): Promise<Suggestion> {
	await transact(
		db,
		async () => {
			const me = await acting(db, user);
			const s = await loadSuggestion(db, id);
			allow(can(me, 'withdraw-own', { owner: s.actor }), 'withdraw');
			const may =
				s.state === 'open' ||
				s.state === 'proposed' ||
				(s.state === 'pending' && s.decidedBy === me.id);
			if (!may) throw new EditorialError('state', [`suggestion ${id} is ${s.state}`]);
			return {
				events: [
					{
						actor: me.id,
						type: 'suggestion.withdraw',
						wordId: s.wordId,
						suggestionId: id,
						data: {}
					}
				],
				statements: (evs: StoredEvent[]) => [
					updateSuggestion(db, id, s.state, { state: 'withdrawn', updated_at: evs[0].at })
				]
			};
		},
		options
	);
	return loadSuggestion(db, id);
}

export interface SuggestionSummary extends Suggestion {
	up: number;
	down: number;
	/** Comments not hidden. */
	comments: number;
}

export interface SuggestionFilter {
	states?: readonly State[];
	wordId?: number;
	actor?: number;
	kind?: Kind;
}

export interface ListOptions {
	before?: number | null;
	limit?: number;
}

/** Suggestions, newest first, with their votes and comment counts. */
export async function listSuggestions(
	db: D1Database,
	filter: SuggestionFilter = {},
	options: ListOptions = {}
): Promise<Page<SuggestionSummary>> {
	const where: string[] = [];
	const params: Value[] = [];
	if (filter.states) {
		const states = filter.states.filter((s) => (STATES as readonly string[]).includes(s));
		if (states.length === 0) return { items: [], next: null };
		where.push(`state IN (${states.map(() => '?').join(', ')})`);
		params.push(...states);
	}
	if (filter.wordId !== undefined) {
		where.push('word_id = ?');
		params.push(filter.wordId);
	}
	if (filter.actor !== undefined) {
		where.push('actor = ?');
		params.push(filter.actor);
	}
	if (filter.kind !== undefined) {
		where.push('kind = ?');
		params.push(filter.kind);
	}
	const sql = `SELECT ${SUGGESTION_COLUMNS.join(', ')},
		(SELECT COUNT(*) FROM votes v WHERE v.suggestion_id = suggestions.id AND v.value = 1) AS up,
		(SELECT COUNT(*) FROM votes v WHERE v.suggestion_id = suggestions.id AND v.value = -1) AS down,
		(SELECT COUNT(*) FROM comments c WHERE c.suggestion_id = suggestions.id AND c.hidden_at IS NULL)
			AS comment_count
		FROM suggestions WHERE ${[...where, '{where}'].join(' AND ')}`;
	const p = await page<SuggestionRow & { up: number; down: number; comment_count: number }>(
		db,
		sql,
		params,
		options
	);
	return {
		items: p.items.map((r) => ({
			...toSuggestion(r),
			up: r.up,
			down: r.down,
			comments: r.comment_count
		})),
		next: p.next
	};
}

export const suggestionsByPerson = (db: D1Database, actor: number, options: ListOptions = {}) =>
	listSuggestions(db, { actor }, options);

/** The entry as it was at `version`, from its history: version n is its nth word event. */
async function docAtVersion(db: D1Database, wordId: number, version: number): Promise<Word | null> {
	if (!Number.isInteger(version) || version < 1) return null;
	const row = await first<{ data: string }>(
		db,
		`SELECT data FROM events WHERE word_id = ? AND type IN ${typesIn(WORD_EVENTS)} ORDER BY id LIMIT 1 OFFSET ?`,
		wordId,
		version - 1
	);
	return row ? (JSON.parse(row.data) as { doc: Word }).doc : null;
}

export interface CommentView {
	id: number;
	actor: number;
	/** Null when hidden, unless the viewer is a reviewer or above. */
	body: string | null;
	hidden: boolean;
	hiddenBy: number | null;
	/** Why it was hidden or shown again; for reviewers and above. */
	hiddenReason: string | null;
	createdAt: string;
}

export interface Votes {
	up: number;
	down: number;
	/** The viewer's own vote: 1, -1, or 0 for none. */
	mine: -1 | 0 | 1;
}

export interface DefinitionView {
	/** The definition it would change; null for a new one. */
	n: number | null;
	/** Its version as it stands now, for accepting a stale one. */
	version: number | null;
	/** As it was when the suggestion was written; null for a new one. */
	before: Sense[] | null;
	/** As it would be; no senses, taken out. */
	after: Sense[];
	/** For a stale suggestion, as it stands now. */
	current: Sense[] | null;
}

export interface SuggestionView {
	suggestion: Suggestion;
	/** The entry as it stands now; null for a new entry not yet accepted. */
	entry: Entry | null;
	/** What the proposal changes in the entry as it was written against (empty for a new one). */
	diff: FieldDiff[];
	/** A split's two parts, each against the entry it was written against. */
	split: { keep: FieldDiff[]; into: FieldDiff[] } | null;
	/** The status of the entry it was written against. */
	was: Status | null;
	/** Undecided, and the entry, or the definition, has changed since: the decider must compare again. */
	stale: boolean;
	/** For a stale suggestion, what it would change in the entry as it stands now. */
	current: FieldDiff[] | null;
	/** Of a suggested definition, which `diff` says nothing of. */
	definition: DefinitionView | null;
	votes: Votes;
	comments: CommentView[];
	/** The suggestion's events, oldest first. */
	events: StoredEvent[];
}

type Compared = Pick<SuggestionView, 'diff' | 'split' | 'was' | 'stale' | 'current' | 'definition'>;

/** What a suggested definition changes. */
async function definitionCompared(db: D1Database, s: Suggestion): Promise<Compared> {
	const { n, senses: after } = s.proposal as DefinitionProposal;
	const now = n === undefined ? null : await latestDefinition(db, n);
	const was = n === undefined ? null : await definitionAt(db, n, s.baseVersion!);
	const stale = LIVE.includes(s.state) && now !== null && now.version !== s.baseVersion;
	return {
		diff: [],
		split: null,
		was: null,
		stale,
		current: null,
		definition: {
			n: n ?? null,
			version: now?.version ?? null,
			before: was?.senses ?? null,
			after,
			current: stale ? now.senses : null
		}
	};
}

/** What a suggestion on an entry itself changes in it. */
async function entryCompared(
	db: D1Database,
	s: Suggestion,
	entry: Entry | null
): Promise<Compared> {
	const base =
		s.wordId !== null && s.baseVersion !== null
			? await docAtVersion(db, s.wordId, s.baseVersion)
			: null;
	const live = LIVE.includes(s.state);
	const stale = live && entry !== null && s.baseVersion !== null && entry.version !== s.baseVersion;
	const common = { was: base?.status ?? null, stale, definition: null };
	const before = base ? proposalOf(base) : null;
	if (s.kind === 'split') {
		const { keep, into } = s.proposal as SplitProposal;
		const split = { keep: diffProposal(before, keep), into: diffProposal(null, into) };
		return { ...common, diff: [], split, current: null };
	}
	const p = s.proposal as Proposal;
	return {
		...common,
		diff: diffProposal(before, p),
		split: null,
		current:
			stale && entry ? diffProposal(proposalOf(entry.word), keepUnshown(p, entry.word)) : null
	};
}

/** One suggestion with everything its page shows. `viewer` may be null. */
export async function getSuggestion(
	db: D1Database,
	viewer: SessionUser | null,
	id: number
): Promise<SuggestionView> {
	const s = await loadSuggestion(db, id);
	const entry = s.wordId !== null ? await getEntry(db, s.wordId) : null;
	const compared = await (s.kind === 'definition'
		? definitionCompared(db, s)
		: entryCompared(db, s, entry));

	const [votes, mine, comments, events] = await Promise.all([
		first<{ up: number; down: number }>(
			db,
			`SELECT COALESCE(SUM(value = 1), 0) AS up, COALESCE(SUM(value = -1), 0) AS down
			FROM votes WHERE suggestion_id = ?`,
			id
		),
		viewer
			? first<{ value: -1 | 1 }>(
					db,
					'SELECT value FROM votes WHERE suggestion_id = ? AND actor = ?',
					id,
					viewer.id
				)
			: null,
		all<{
			id: number;
			actor: number;
			body: string;
			created_at: string;
			hidden_at: string | null;
			hidden_by: number | null;
			hidden_reason: string | null;
		}>(
			db,
			`SELECT id, actor, body, created_at, hidden_at, hidden_by, hidden_reason FROM comments
			WHERE suggestion_id = ? ORDER BY id`,
			id
		),
		eventsBySuggestion(db, id, { limit: 1000 })
	]);
	const seesHidden = viewer !== null && atLeast(viewer.role, 'reviewer');
	return {
		suggestion: s,
		entry,
		...compared,
		votes: { up: votes?.up ?? 0, down: votes?.down ?? 0, mine: mine?.value ?? 0 },
		comments: comments.map((c) => ({
			id: c.id,
			actor: c.actor,
			body: c.hidden_at === null || seesHidden ? c.body : null,
			hidden: c.hidden_at !== null,
			hiddenBy: seesHidden ? c.hidden_by : null,
			hiddenReason: seesHidden ? c.hidden_reason : null,
			createdAt: c.created_at
		})),
		events: events.items.reverse()
	};
}
