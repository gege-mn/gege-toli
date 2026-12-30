import { isReasonCode, type ReasonCode } from '../../content/reasons.ts';
import type { SessionUser } from '../../session.ts';
import { versionText, type DefinitionVersion } from '../../definitions.ts';
import { canonicalWord, type Word } from '../../words.ts';
import { all, first } from '../db.ts';
import { definitionVersions, planVersion, versionKey } from '../definitions.ts';
import { EntryError, getEntries, planEntryChanges, type Change } from '../entries.ts';
import {
	DEFINITION_CHANGES,
	transact,
	typesIn,
	WORD_CHANGES,
	WORD_EVENTS,
	type EventDraft,
	type StoredEvent
} from '../events.ts';
import { can } from '../policy.ts';
import {
	acting,
	allow,
	dateOf,
	EditorialError,
	LIMITS,
	nowOf,
	person,
	required,
	type Options
} from './common.ts';
import { judged, proposalOf } from './proposal.ts';
import { LIVE, updateSuggestion, type State } from './suggestions.ts';

/**
 * A rollback is one batch: at most this many entries and definitions restored, and suggestions
 * rejected.
 */
const ROLLBACK_MAX_ENTRIES = 100;
const ROLLBACK_MAX_SUGGESTIONS = 300;
const ROLLBACK_MAX_COMMENTS = 300;

export interface RollbackInput {
	/** Whose changes. */
	of: number;
	/** The window, ISO 8601: from inclusive, to exclusive. */
	from: string;
	to: string;
	/** Why; the reason of every event the rollback appends. */
	reason: string;
	/** The code their undecided suggestions are rejected with; `other` by default. */
	code?: ReasonCode;
	/**
	 * The digest (`planDigest`) of the dry run that was shown: the rollback refuses as `stale`
	 * unless the plan it computes inside its transaction is that one.
	 */
	expect?: string;
}

export interface Restore {
	wordId: number;
	/** The entry's version now; the restore makes the next. */
	version: number;
	/** Their events on it in the window, undone. */
	events: number[];
	/** What the entry becomes: as it was before their first change, or rejected if they made it. */
	doc: Word;
	/** They made the entry, so there is nothing before to go back to. */
	created: boolean;
}

export interface Skip {
	wordId: number;
	/** Their events on it in the window, left as they are. */
	events: number[];
	/**
	 * `changed-later`: someone else changed it after their first change in the window, or they
	 * did after the window; `confirmed`: it would undo what another editor confirmed, which needs
	 * a second editor.
	 */
	why: 'changed-later' | 'confirmed';
	/** The later events that stopped it. */
	later: number[];
}

export interface DefinitionRestore {
	/** The definition's number, and the entry from whose page they first changed it in the window. */
	n: number;
	wordId: number;
	/** Their events on it in the window, undone. */
	events: number[];
	/** It as it stands; no senses, taken out. */
	now: DefinitionVersion;
	/** The version the restore makes: what stood before their first change, or none if they made it. */
	next: DefinitionVersion;
	/** They made it, so there is nothing before to go back to. */
	created: boolean;
}

export interface DefinitionPlan {
	restore: DefinitionRestore[];
	/** Those already as they were before: nothing to write. */
	unchanged: { n: number; wordId: number; events: number[] }[];
	/** Those someone else changed after their first change, or they did after the window. */
	skipped: { n: number; wordId: number; events: number[]; why: 'changed-later'; later: number[] }[];
}

export interface RollbackPlan {
	of: number;
	from: string;
	to: string;
	restore: Restore[];
	/** Entries already as they were before (their changes cancelled out): nothing to write. */
	unchanged: { wordId: number; events: number[] }[];
	skipped: Skip[];
	definitions: DefinitionPlan;
	/**
	 * Suggestions to be rejected: their undecided ones opened in the window, and those they
	 * accepted in it that still wait for a second editor.
	 */
	suggestions: number[];
	/** Their comments written in the window and shown, to be hidden. */
	comments: number[];
	/** Their requests made in the window that still wait for a second editor, to be cancelled. */
	requests: number[];
	/** Why it cannot be carried out as it stands; empty when it can. */
	problems: string[];
}

const VERSIONS = typesIn(WORD_EVENTS);

const instant = (iso: string, what: string) => {
	const t = Date.parse(iso);
	if (typeof iso !== 'string' || Number.isNaN(t)) {
		throw new EditorialError('invalid', [`${what} is not a time`]);
	}
	return new Date(t).toISOString();
};

/**
 * Their events on entries and definitions count as theirs when they appended them, opened the
 * suggestion they came from, or accepted it.
 */
const THEIRS = '(e.actor = ?1 OR s.actor = ?1 OR s.decided_by = ?1)';

const eventsOf = (
	db: D1Database,
	types: Parameters<typeof typesIn>[0],
	of: number,
	from: string,
	to: string
) =>
	all<{ id: number; word_id: number; type: string; data: string }>(
		db,
		`SELECT e.id, e.word_id, e.type, e.data FROM events e
		LEFT JOIN suggestions s ON s.id = e.suggestion_id
		WHERE e.type IN ${typesIn(types)} AND e.at >= ?2 AND e.at < ?3 AND ${THEIRS}
		ORDER BY e.id`,
		of,
		from,
		to
	);

/** What becomes of the definitions they changed in the window. */
async function definitionsBack(
	db: D1Database,
	of: number,
	from: string,
	to: string
): Promise<DefinitionPlan> {
	const mine = (await eventsOf(db, DEFINITION_CHANGES, of, from, to)).map((e) => ({
		id: e.id,
		wordId: e.word_id,
		...(JSON.parse(e.data) as { n: number; version: number })
	}));
	const theirs = new Set(mine.map((e) => e.id));
	const byNumber = Map.groupBy(mine, (e) => e.n);
	const made = Map.groupBy(
		await all<{ n: number; version: number; event: number }>(
			db,
			`SELECT n, version, event FROM definition_versions
			WHERE n IN (SELECT value FROM json_each(?)) AND event IS NOT NULL ORDER BY n, version`,
			JSON.stringify([...byNumber.keys()])
		),
		(e) => e.n
	);
	const latest = [...made].map(([n, versions]) => [n, versions.at(-1)!.version] as const);
	const firsts = [...byNumber].map(([n, [e]]) => [n, e.version - 1] as const);
	const versions = await definitionVersions(db, [...latest, ...firsts]);
	const standing = new Map(latest.map(([n, version]) => [n, versions.get(versionKey(n, version))]));

	const plan: DefinitionPlan = { restore: [], unchanged: [], skipped: [] };
	for (const [n, list] of byNumber) {
		const [{ wordId, version }] = list;
		const events = list.map((e) => e.id);
		const later = (made.get(n) ?? [])
			.map((e) => e.event)
			.filter((event) => event > events[0] && !theirs.has(event));
		if (later.length > 0) {
			plan.skipped.push({ n, wordId, events, why: 'changed-later', later });
			continue;
		}
		const now = standing.get(n);
		if (!now) continue;
		const before = versions.get(versionKey(n, version - 1));
		const { senses, writers } = before ?? { senses: [], writers: now.writers };
		const same = JSON.stringify([senses, writers]) === JSON.stringify([now.senses, now.writers]);
		if (same) plan.unchanged.push({ n, wordId, events });
		else {
			const next = { ...now, version: now.version + 1, senses, writers };
			plan.restore.push({ n, wordId, events, now, next, created: !before });
		}
	}
	return plan;
}

async function compute(
	db: D1Database,
	me: SessionUser,
	input: RollbackInput,
	date: string
): Promise<RollbackPlan> {
	const from = instant(input.from, 'from');
	const to = instant(input.to, 'to');
	if (from >= to) throw new EditorialError('invalid', ['the window ends before it starts']);
	const of = input.of;
	const subject = await person(db, of);
	if (!subject) throw new EditorialError('not-found', [`contributor ${of}`]);
	if (of === me.id) throw new EditorialError('forbidden', ['not your own changes']);
	if (subject.role === 'owner')
		throw new EditorialError('forbidden', ['not the changes of the owner']);

	const mine = await eventsOf(db, WORD_CHANGES, of, from, to);
	const byWord = new Map<number, { ids: number[]; first: { type: string; data: string } }>();
	for (const e of mine) {
		const w = byWord.get(e.word_id);
		if (w) w.ids.push(e.id);
		else byWord.set(e.word_id, { ids: [e.id], first: e });
	}
	const theirIds = new Set(mine.map((e) => e.id));
	const entries = await getEntries(db, [...byWord.keys()]);

	const restore: Restore[] = [];
	const unchanged: RollbackPlan['unchanged'] = [];
	const skipped: Skip[] = [];
	const splitFrom = new Map<number, number>();
	for (const [wordId, { ids, first: e0 }] of byWord) {
		const entry = entries.get(wordId);
		if (!entry) continue;
		const later = (
			await all<{ id: number }>(
				db,
				`SELECT id FROM events WHERE word_id = ? AND id > ? AND type IN ${VERSIONS} ORDER BY id`,
				wordId,
				ids[0]
			)
		)
			.map((r) => r.id)
			.filter((id) => !theirIds.has(id));
		if (later.length > 0) {
			skipped.push({ wordId, events: ids, why: 'changed-later', later });
			continue;
		}
		const before = await first<{ data: string }>(
			db,
			`SELECT data FROM events WHERE word_id = ? AND id < ? AND type IN ${VERSIONS}
			ORDER BY id DESC LIMIT 1`,
			wordId,
			ids[0]
		);
		let doc: Word;
		const created = before === null;
		if (before) {
			doc = (JSON.parse(before.data) as { doc: Word }).doc;
		} else {
			const was = (JSON.parse(e0.data) as { from?: number }).from;
			if (e0.type === 'word.create' && was !== undefined) splitFrom.set(wordId, was);
			const rest = proposalOf(entry.word);
			delete rest.replacedBy;
			doc = canonicalWord({ ...judged(rest, null, 'rejected', [me.id], date), id: wordId });
		}
		const undone =
			entry.word.status === 'rejected'
				? []
				: (entry.word.reviews ?? []).filter(
						({ by }) => by !== of && by !== me.id && !doc.reviews?.some((r) => r.by === by)
					);
		if (undone.length > 0 && me.role !== 'owner') {
			skipped.push({ wordId, events: ids, why: 'confirmed', later: [] });
			continue;
		}
		if (created && entry.word.status === 'rejected') {
			unchanged.push({ wordId, events: ids });
		} else if (JSON.stringify(doc) === JSON.stringify(entry.word)) {
			unchanged.push({ wordId, events: ids });
		} else {
			restore.push({ wordId, version: entry.version, events: ids, doc, created });
		}
	}

	// An entry they split off points back to the one it came from, if that one stays live.
	const restored = new Map(restore.map((r) => [r.wordId, r.doc]));
	const others = await getEntries(
		db,
		[...splitFrom.values()].filter((id) => !restored.has(id))
	);
	for (const r of restore) {
		const was = splitFrom.get(r.wordId);
		if (was === undefined) continue;
		const target = restored.get(was) ?? others.get(was)?.word;
		if (target && target.status !== 'rejected') r.doc = { ...r.doc, replacedBy: was };
	}

	const definitions = await definitionsBack(db, of, from, to);

	const suggestions = (
		await all<{ id: number }>(
			db,
			`SELECT id FROM suggestions WHERE (actor = ?1 AND state IN (${LIVE.map((_, i) => `?${i + 4}`).join(', ')})
			AND created_at >= ?2 AND created_at < ?3)
			OR (decided_by = ?1 AND state = 'pending' AND decided_at >= ?2 AND decided_at < ?3)
			ORDER BY id`,
			of,
			from,
			to,
			...LIVE
		)
	).map((r) => r.id);
	// Comments and requests are not events: they are hidden and cancelled as a person would, in
	// the batch that appends the rollback, and showing a comment again undoes it as ever.
	const comments = (
		await all<{ id: number }>(
			db,
			`SELECT id FROM comments WHERE actor = ? AND hidden_at IS NULL
			AND created_at >= ? AND created_at < ? ORDER BY id`,
			of,
			from,
			to
		)
	).map((r) => r.id);
	const requests = (
		await all<{ id: number }>(
			db,
			`SELECT id FROM role_requests WHERE first_by = ? AND state = 'open'
			AND created_at >= ? AND created_at < ? ORDER BY id`,
			of,
			from,
			to
		)
	).map((r) => r.id);

	const problems: string[] = [];
	const changed = restore.length + definitions.restore.length;
	if (changed > ROLLBACK_MAX_ENTRIES) {
		const what = definitions.restore.length > 0 ? 'entries and definitions' : 'entries';
		problems.push(`${changed} ${what} is over ${ROLLBACK_MAX_ENTRIES}: narrow the window`);
	} else if (restore.length > 0) {
		try {
			await planEntryChanges(db, changesOf(restore, me.id, null));
		} catch (e) {
			if (!(e instanceof EntryError)) throw e;
			problems.push(...e.problems);
		}
	}
	if (suggestions.length > ROLLBACK_MAX_SUGGESTIONS) {
		problems.push(
			`${suggestions.length} suggestions is over ${ROLLBACK_MAX_SUGGESTIONS}: narrow the window`
		);
	}
	if (comments.length > ROLLBACK_MAX_COMMENTS) {
		problems.push(
			`${comments.length} comments is over ${ROLLBACK_MAX_COMMENTS}: narrow the window`
		);
	}
	return {
		of,
		from,
		to,
		restore,
		unchanged,
		skipped,
		definitions,
		suggestions,
		comments,
		requests,
		problems
	};
}

const hex = (bytes: ArrayBuffer) =>
	[...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/**
 * The plan's fingerprint: every entry and definition with its version and what it becomes, every
 * skip, every suggestion, comment and request.
 */
export async function planDigest(plan: RollbackPlan): Promise<string> {
	const canonical = JSON.stringify({
		of: plan.of,
		from: plan.from,
		to: plan.to,
		restore: plan.restore.map((r) => [r.wordId, r.version, r.events, r.created, r.doc]),
		unchanged: plan.unchanged.map((u) => [u.wordId, u.events]),
		skipped: plan.skipped.map((s) => [s.wordId, s.events, s.why, s.later]),
		definitions: [
			plan.definitions.restore.map((d) => [d.wordId, d.events, d.created, versionText(d.next)]),
			plan.definitions.unchanged.map((d) => [d.n, d.events]),
			plan.definitions.skipped.map((d) => [d.n, d.events, d.why, d.later])
		],
		suggestions: plan.suggestions,
		comments: plan.comments,
		requests: plan.requests,
		problems: plan.problems
	});
	return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical)));
}

// D1 binds at most 100 parameters to a statement.
const chunks = (ids: readonly number[], size = 90) =>
	Array.from({ length: Math.ceil(ids.length / size) }, (_, i) =>
		ids.slice(i * size, (i + 1) * size)
	);

const changesOf = (restore: readonly Restore[], actor: number, reason: string | null): Change[] =>
	restore.map((r) => ({
		type: 'word.edit',
		actor,
		id: r.wordId,
		doc: r.doc,
		expectedVersion: r.version,
		reason
	}));

/** Exactly what `rollback` would do now, changing nothing. */
export async function planRollback(
	db: D1Database,
	user: SessionUser | null,
	input: RollbackInput,
	options: Options = {}
): Promise<RollbackPlan> {
	const me = await acting(db, user);
	allow(can(me, 'rollback'), 'roll back');
	return compute(db, me, input, dateOf(nowOf(options)));
}

/**
 * Rolls back one person's changes over a time window: every entry they changed in it goes back to
 * how it was before their first change there (one they made is rejected), unless someone changed
 * it after them, or it would undo what another editor confirmed and this one is not the owner:
 * those are skipped and listed. Every definition they changed goes back likewise, or is taken out
 * if they made it.
 * Their undecided suggestions opened in the window, and those they accepted in it that wait for
 * a second editor, are rejected; their comments in it are hidden and their requests in it that wait
 * for a second editor cancelled. One `rollback` event, then the entries' `word.edit` events, the
 * definitions' and the rejections, in one batch with the comments and requests. History keeps everything. With
 * `expect`, it refuses (`stale`) a plan that is not the dry run shown.
 */
export async function rollback(
	db: D1Database,
	user: SessionUser | null,
	input: RollbackInput,
	options: Options = {}
): Promise<{ plan: RollbackPlan; event: StoredEvent; events: StoredEvent[] }> {
	const reason = required(input.reason, LIMITS.words, 'reason');
	const code = input.code ?? 'other';
	if (!isReasonCode(code)) throw new EditorialError('invalid', ['unknown reason code']);
	const { events, result } = await transact(
		db,
		async () => {
			const me = await acting(db, user);
			allow(can(me, 'rollback'), 'roll back');
			const plan = await compute(db, me, input, dateOf(nowOf(options)));
			if (input.expect !== undefined && (await planDigest(plan)) !== input.expect) {
				throw new EditorialError('stale', ['the plan is not the one shown']);
			}
			if (plan.problems.length > 0) throw new EditorialError('invalid', plan.problems);
			if (
				plan.restore.length === 0 &&
				plan.definitions.restore.length === 0 &&
				plan.suggestions.length === 0 &&
				plan.comments.length === 0 &&
				plan.requests.length === 0
			) {
				throw new EditorialError('unchanged', ['nothing to roll back']);
			}
			const entries =
				plan.restore.length > 0
					? await planEntryChanges(db, changesOf(plan.restore, me.id, reason))
					: null;
			const definitions = await Promise.all(
				plan.definitions.restore.map(({ now, next, wordId }) =>
					planVersion(db, now, next, { actor: me.id, wordId, reason })
				)
			);
			const states = new Map<number, { id: number; state: State; word_id: number | null }>();
			for (const ids of chunks(plan.suggestions)) {
				const rows = await all<{ id: number; state: State; word_id: number | null }>(
					db,
					`SELECT id, state, word_id FROM suggestions WHERE id IN (${ids.map(() => '?').join(', ')})`,
					...ids
				);
				for (const r of rows) states.set(r.id, r);
			}
			const n = entries?.events.length ?? 0;
			const rejections = 1 + n + definitions.length;
			const undone = [
				...plan.restore,
				...plan.unchanged,
				...plan.definitions.restore,
				...plan.definitions.unchanged
			];
			const left = [...plan.skipped, ...plan.definitions.skipped];
			const drafts: EventDraft[] = [
				{
					actor: me.id,
					type: 'rollback',
					subject: plan.of,
					data: {
						of: plan.of,
						from: plan.from,
						to: plan.to,
						events: undone.flatMap((r) => r.events).sort((a, b) => a - b),
						skipped: left.flatMap((s) => s.events).sort((a, b) => a - b)
					},
					reason
				},
				...(entries?.events ?? []),
				...definitions.map((d) => d.event),
				...plan.suggestions.map((id): EventDraft => ({
					actor: me.id,
					type: 'suggestion.reject',
					wordId: states.get(id)?.word_id ?? null,
					suggestionId: id,
					data: { code },
					reason
				}))
			];
			return {
				events: drafts,
				statements: (evs: StoredEvent[]) => [
					...(entries ? entries.statements(evs.slice(1, 1 + n)) : []),
					...definitions.flatMap((d, i) => d.statements(evs[1 + n + i])),
					...plan.suggestions.map((id, i) => {
						const at = evs[rejections + i].at;
						return updateSuggestion(db, id, states.get(id)!.state, {
							state: 'rejected',
							reason_code: code,
							decided_by: me.id,
							decided_at: at,
							decision: reason,
							updated_at: at
						});
					}),
					...chunks(plan.comments).map((ids) =>
						db
							.prepare(
								`UPDATE comments SET hidden_at = ?, hidden_by = ?, hidden_reason = ?
								WHERE hidden_at IS NULL AND id IN (${ids.map(() => '?').join(', ')})`
							)
							.bind(evs[0].at, me.id, reason, ...ids)
					),
					...chunks(plan.requests).map((ids) =>
						db
							.prepare(
								`UPDATE role_requests SET state = 'cancelled', second_by = ?, closed_at = ?
								WHERE state = 'open' AND id IN (${ids.map(() => '?').join(', ')})`
							)
							.bind(me.id, evs[0].at, ...ids)
					)
				],
				result: plan
			};
		},
		options
	);
	return { plan: result, event: events[0], events };
}
