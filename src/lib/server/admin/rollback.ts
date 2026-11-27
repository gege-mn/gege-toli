import type { Status, Word } from '../../words.ts';
import { all } from '../db.ts';
import { getEntries } from '../entries.ts';
import { getEvent } from '../events.ts';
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

export interface PlanView {
	restore: { now: EntryLook; after: EntryLook; created: boolean; events: number[] }[];
	unchanged: { now: EntryLook | null; events: number[] }[];
	skipped: { now: EntryLook | null; why: Skip['why']; events: number[]; later: number[] }[];
	suggestions: number[];
	problems: string[];
}

/** The plan with each entry as it stands, for reading beside what it would become. */
export async function viewPlan(db: D1Database, plan: RollbackPlan): Promise<PlanView> {
	const ids = [
		...plan.restore.map((r) => r.wordId),
		...plan.unchanged.map((u) => u.wordId),
		...plan.skipped.map((s) => s.wordId)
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
		suggestions: plan.suggestions,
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
	/** The suggestions it rejected. */
	suggestions: number[];
	/** Their events it undid, and those it left. */
	undone: number[];
	skipped: number[];
}

/**
 * A rollback that ran, from its event: the entries' edits and the rejections
 * follow it in the same batch, by the same editor, at the same time, with the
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
	}>(
		db,
		`SELECT id, type, word_id, suggestion_id FROM events
		WHERE id > ? AND id <= ? AND actor = ? AND at = ? AND reason IS ?
		AND type IN ('word.edit', 'suggestion.reject') ORDER BY id`,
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
		suggestions: run
			.filter((e) => e.type === 'suggestion.reject' && e.suggestion_id !== null)
			.map((e) => e.suggestion_id!),
		undone: data.events ?? [],
		skipped: data.skipped ?? []
	};
}
