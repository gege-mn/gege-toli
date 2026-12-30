import type { Sense } from '../../definitions.ts';
import type { Status, Word } from '../../words.ts';
import { all, first } from '../db.ts';
import { getEntries } from '../entries.ts';
import { DEFINITION_CHANGES, getEvent, typesIn } from '../events.ts';
import type { RollbackPlan, Skip } from '../editorial/index.ts';

// What the rollback page shows of a plan and of a rollback that ran.

export interface EntryLook {
	id: number;
	bichig: string;
	roman: string;
	cyrillic: string[];
	status: Status;
}

const look = (id: number, w: Omit<Word, 'id'> | Word): EntryLook => ({
	id,
	bichig: w.bichig,
	roman: w.roman,
	cyrillic: w.cyrillic,
	status: w.status
});

/** A definition in the plan, with the entry from whose page it was changed. */
interface DefinitionLook {
	n: number;
	entry: EntryLook | null;
	events: number[];
}

export interface PlanView {
	restore: { now: EntryLook; after: EntryLook; created: boolean; events: number[] }[];
	unchanged: { now: EntryLook | null; events: number[] }[];
	skipped: { now: EntryLook | null; why: Skip['why']; events: number[]; later: number[] }[];
	definitions: {
		/** As it stands, and as it would be; no senses, taken out. */
		restore: (DefinitionLook & { now: Sense[]; after: Sense[]; created: boolean })[];
		unchanged: DefinitionLook[];
		skipped: (DefinitionLook & { why: 'changed-later'; later: number[] })[];
	};
	suggestions: number[];
	comments: number;
	requests: number;
	problems: string[];
}

/** The plan with each entry as it stands, for reading beside what it would become. */
export async function viewPlan(db: D1Database, plan: RollbackPlan): Promise<PlanView> {
	const { definitions } = plan;
	const ids = [
		...plan.restore.map((r) => r.wordId),
		...plan.unchanged.map((u) => u.wordId),
		...plan.skipped.map((s) => s.wordId),
		...[...definitions.restore, ...definitions.unchanged, ...definitions.skipped].map(
			(d) => d.wordId
		)
	];
	const entries = await getEntries(db, ids);
	const now = (id: number) => {
		const e = entries.get(id);
		return e ? look(id, e.word) : null;
	};
	return {
		restore: plan.restore.map((r) => ({
			now: now(r.wordId) ?? look(r.wordId, r.doc),
			after: look(r.wordId, r.doc),
			created: r.created,
			events: r.events
		})),
		unchanged: plan.unchanged.map((u) => ({ now: now(u.wordId), events: u.events })),
		skipped: plan.skipped.map((s) => ({
			now: now(s.wordId),
			why: s.why,
			events: s.events,
			later: s.later
		})),
		definitions: {
			restore: definitions.restore.map((d) => ({
				n: d.n,
				entry: now(d.wordId),
				events: d.events,
				now: d.now.senses,
				after: d.next.senses,
				created: d.created
			})),
			unchanged: definitions.unchanged.map(({ n, wordId, events }) => ({
				n,
				entry: now(wordId),
				events
			})),
			skipped: definitions.skipped.map(({ n, wordId, events, why, later }) => ({
				n,
				entry: now(wordId),
				events,
				why,
				later
			}))
		},
		suggestions: plan.suggestions,
		comments: plan.comments.length,
		requests: plan.requests.length,
		problems: plan.problems
	};
}

export interface RollbackDone {
	event: number;
	at: string;
	actor: number;
	of: number;
	from: string;
	to: string;
	reason: string | null;
	/** The entries it changed, by the `word.edit` event that changed each. */
	entries: { id: number; event: number }[];
	/** The definitions it changed, each with the entry it is under and the event. */
	definitions: { n: number; entry: number; event: number }[];
	/** The suggestions it rejected. */
	suggestions: number[];
	/** How many of their comments it hid, and of their requests it cancelled. */
	comments: number;
	requests: number;
	/** Their events it undid, and those it left. */
	undone: number[];
	skipped: number[];
}

/**
 * A rollback that ran, from its event: the entries' edits, the definitions'
 * changes and the rejections follow it in the same batch, by the same editor, at the same time, with the
 * same reason.
 */
export async function rollbackDone(db: D1Database, id: number): Promise<RollbackDone | null> {
	const event = await getEvent(db, id);
	if (!event || event.type !== 'rollback') return null;
	const data = event.data as {
		of: number;
		from: string;
		to: string;
		events: number[];
		skipped: number[];
	};
	const after = await all<{
		id: number;
		type: string;
		word_id: number | null;
		suggestion_id: number | null;
		n: number | null;
	}>(
		db,
		`SELECT id, type, word_id, suggestion_id, json_extract(data, '$.n') AS n FROM events
		WHERE id > ? AND id <= ? AND actor = ? AND at = ? AND reason IS ?
		AND type IN ${typesIn(['word.edit', 'suggestion.reject', ...DEFINITION_CHANGES])} ORDER BY id`,
		id,
		id + 400,
		event.actor,
		event.at,
		event.reason
	);
	const run: typeof after = [];
	for (const e of after) {
		if (e.id !== id + 1 + run.length) break;
		run.push(e);
	}
	// Comments and requests are not events: the rollback stamps them with its editor and time.
	const [comments, requests] = await Promise.all([
		first<{ n: number }>(
			db,
			'SELECT COUNT(*) AS n FROM comments WHERE hidden_by = ? AND hidden_at = ?',
			event.actor,
			event.at
		),
		first<{ n: number }>(
			db,
			"SELECT COUNT(*) AS n FROM role_requests WHERE state = 'cancelled' AND second_by = ? AND closed_at = ?",
			event.actor,
			event.at
		)
	]);
	return {
		event: id,
		at: event.at,
		actor: event.actor,
		of: data.of,
		from: data.from,
		to: data.to,
		reason: event.reason,
		entries: run
			.filter((e) => e.type === 'word.edit' && e.word_id !== null)
			.map((e) => ({ id: e.word_id!, event: e.id })),
		definitions: run.flatMap(({ n, word_id, id: event }) =>
			n !== null && word_id !== null ? [{ n, entry: word_id, event }] : []
		),
		suggestions: run
			.filter((e) => e.type === 'suggestion.reject' && e.suggestion_id !== null)
			.map((e) => e.suggestion_id!),
		comments: comments?.n ?? 0,
		requests: requests?.n ?? 0,
		undone: data.events ?? [],
		skipped: data.skipped ?? []
	};
}
