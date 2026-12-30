import type { EventType } from '../events/event.ts';
import { eventHash, GENESIS } from '../events/hash.ts';
import { all, first, insertRows, page, scan, type Page } from './db.ts';

export interface EventDraft {
	actor: number;
	type: EventType;
	wordId?: number | null;
	suggestionId?: number | null;
	subject?: number | null;
	data: unknown;
	reason?: string | null;
	/** Defaults to the time of the append. */
	at?: string;
}

export interface StoredEvent {
	id: number;
	at: string;
	actor: number;
	type: EventType;
	wordId: number | null;
	suggestionId: number | null;
	subject: number | null;
	data: unknown;
	reason: string | null;
	prevHash: string;
	hash: string;
}

export interface EventRow extends Record<string, unknown> {
	id: number;
	at: string;
	actor: number;
	type: string;
	word_id: number | null;
	suggestion_id: number | null;
	subject: number | null;
	data: string;
	reason: string | null;
	prev_hash: string;
	hash: string;
}

export interface Head {
	id: number;
	hash: string;
	at?: string;
}

export const COLUMNS = [
	'id',
	'at',
	'actor',
	'type',
	'word_id',
	'suggestion_id',
	'subject',
	'data',
	'reason',
	'prev_hash',
	'hash'
] as const;

const fromRow = (r: EventRow): StoredEvent => ({
	id: r.id,
	at: r.at,
	actor: r.actor,
	type: r.type as EventType,
	wordId: r.word_id,
	suggestionId: r.suggestion_id,
	subject: r.subject,
	data: JSON.parse(r.data),
	reason: r.reason,
	prevHash: r.prev_hash,
	hash: r.hash
});

/**
 * Chains drafts onto `head`: ids follow on, each prev_hash is the hash before it, and `data` is
 * stored as `JSON.stringify(draft.data)`, the exact text the hash covers.
 */
export async function chain(head: Head, drafts: readonly EventDraft[], at: string) {
	const rows: EventRow[] = [];
	let prev = head;
	for (const d of drafts) {
		const wanted = d.at ?? at;
		// Times never go back, so the log is in the order of its times as well as of its numbers.
		const row: EventRow = {
			id: prev.id + 1,
			at: prev.at && prev.at > wanted ? prev.at : wanted,
			actor: d.actor,
			type: d.type,
			word_id: d.wordId ?? null,
			suggestion_id: d.suggestionId ?? null,
			subject: d.subject ?? null,
			data: JSON.stringify(d.data),
			reason: d.reason ?? null,
			prev_hash: prev.hash,
			hash: ''
		};
		row.hash = await eventHash(row);
		rows.push(row);
		prev = { id: row.id, hash: row.hash, at: row.at };
	}
	return rows;
}

export async function head(db: D1Database): Promise<Head> {
	const row = await first<Head>(db, 'SELECT id, hash, at FROM events ORDER BY id DESC LIMIT 1');
	return row ?? { id: 0, hash: GENESIS };
}

export interface Plan<R> {
	events: EventDraft[];
	/** Statements to run in the same batch, after the events are inserted. */
	statements?: (events: StoredEvent[]) => D1PreparedStatement[];
	result?: R;
}

/** Another append kept winning the race for the head of the chain. */
export class ChainBusy extends Error {
	constructor(attempts: number) {
		super(`the event log stayed busy for ${attempts} attempts`);
	}
}

const CONFLICT = /UNIQUE constraint failed: events\.(prev_hash|id|hash)\b/;
const isConflict = (e: unknown) => {
	for (let x = e; x instanceof Error; x = x.cause) if (CONFLICT.test(x.message)) return true;
	return false;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export interface TransactOptions {
	attempts?: number;
	now?: () => string;
	/** Called after each attempt that lost the race; for tests. */
	onConflict?: (attempt: number) => void;
}

/**
 * Appends events and runs other statements in one D1 batch, all or nothing. `plan` is called
 * with the head of the chain on every attempt and may read the database: because every change
 * appends an event and `prev_hash` is unique, a batch commits only if nothing else committed
 * since that head was read, so what `plan` read is still true when its statements run. It may
 * throw to give up; a lost race calls it again, a bounded number of times.
 */
export async function transact<R = undefined>(
	db: D1Database,
	plan: (head: Head) => Plan<R> | Promise<Plan<R>>,
	options: TransactOptions = {}
): Promise<{ events: StoredEvent[]; result: R }> {
	const attempts = options.attempts ?? 8;
	for (let attempt = 1; attempt <= attempts; attempt++) {
		const h = await head(db);
		const p = await plan(h);
		if (p.events.length === 0) throw new Error('a change with no event');
		const rows = await chain(h, p.events, options.now?.() ?? new Date().toISOString());
		const events = rows.map(fromRow);
		const statements = [
			...insertRows(
				db,
				'events',
				COLUMNS,
				rows.map((r) => COLUMNS.map((c) => r[c]))
			),
			...(p.statements?.(events) ?? [])
		];
		try {
			await db.batch(statements);
			return { events, result: p.result as R };
		} catch (e) {
			if (!isConflict(e)) throw e;
			options.onConflict?.(attempt);
			if (attempt < attempts) await sleep(Math.random() * 10 * attempt);
		}
	}
	throw new ChainBusy(attempts);
}

export const appendEvents = (
	db: D1Database,
	drafts: EventDraft[],
	statements?: (events: StoredEvent[]) => D1PreparedStatement[],
	options?: TransactOptions
) => transact(db, () => ({ events: drafts, statements }), options).then((r) => r.events);

const SELECT = `SELECT ${COLUMNS.join(', ')} FROM events`;

export async function getEvent(db: D1Database, id: number) {
	const row = await first<EventRow>(db, `${SELECT} WHERE id = ?`, id);
	return row ? fromRow(row) : null;
}

export interface PageOptions {
	before?: number | null;
	limit?: number;
}

const paged = async (
	db: D1Database,
	where: string,
	params: (string | number)[],
	options: PageOptions
): Promise<Page<StoredEvent>> => {
	const p = await page<EventRow>(db, `${SELECT} WHERE ${where}{where}`, params, options);
	return { items: p.items.map(fromRow), next: p.next };
};

/** Newest first. */
export const recentEvents = (db: D1Database, options: PageOptions = {}) =>
	paged(db, '', [], options);
export const eventsByWord = (db: D1Database, wordId: number, options: PageOptions = {}) =>
	paged(db, 'word_id = ? AND ', [wordId], options);
export const eventsByActor = (db: D1Database, actor: number, options: PageOptions = {}) =>
	paged(db, 'actor = ? AND ', [actor], options);
export const eventsBySuggestion = (
	db: D1Database,
	suggestionId: number,
	options: PageOptions = {}
) => paged(db, 'suggestion_id = ? AND ', [suggestionId], options);
export const eventsBySubject = (db: D1Database, subject: number, options: PageOptions = {}) =>
	paged(db, 'subject = ? AND ', [subject], options);

/** What changes an entry, as `/changes` and its feed list them; imports are the seed, not changes. */
export const WORD_CHANGES = ['word.create', 'word.edit', 'word.confirm', 'word.split'] as const;
/** What changes a definition: no version of the entry it stands under, whose doc it does not carry. */
export const DEFINITION_CHANGES = [
	'definition.add',
	'definition.edit',
	'definition.remove'
] as const;
/** The events that carry an entry's whole doc: each is one of its versions. */
export const WORD_EVENTS = ['word.import', ...WORD_CHANGES] as const;
/** Event types as an SQL list, `('a', 'b')`: constants, never input. */
export const typesIn = (types: readonly EventType[]) =>
	`(${types.map((t) => `'${t}'`).join(', ')})`;

/**
 * The latest changes to entries and their definitions, newest first. One indexed read per type, so
 * that a log of imports with few changes after them is not scanned to find them.
 */
export async function recentWordChanges(
	db: D1Database,
	options: PageOptions = {}
): Promise<Page<StoredEvent>> {
	const limit = Math.max(1, Math.min(options.limit ?? 50, 1000));
	const before = options.before ?? Number.MAX_SAFE_INTEGER;
	const results = await db.batch<EventRow>(
		[...WORD_CHANGES, ...DEFINITION_CHANGES].map((type) =>
			db
				.prepare(`${SELECT} WHERE type = ? AND id < ? ORDER BY id DESC LIMIT ?`)
				.bind(type, before, limit + 1)
		)
	);
	const rows = results.flatMap((r) => r.results).sort((a, b) => b.id - a.id);
	const items = rows.slice(0, limit).map(fromRow);
	return { items, next: rows.length > limit ? (items.at(-1)?.id ?? null) : null };
}

/** Every event of a word, newest first. */
export const allEventsOfWord = async (db: D1Database, wordId: number) =>
	(await all<EventRow>(db, `${SELECT} WHERE word_id = ? ORDER BY id DESC`, wordId)).map(fromRow);

/**
 * The changes to a word's definitions that were made from the page of another word they are of,
 * newest first: those that stand under it, and those since taken out.
 */
export const definitionEventsBeside = async (db: D1Database, wordId: number) =>
	(
		await all<EventRow>(
			db,
			`${SELECT} WHERE word_id <> ?1 AND id IN (
				SELECT event FROM definition_versions WHERE n IN (
					SELECT n FROM definitions WHERE word_id = ?1
					UNION SELECT v.n FROM events AS e JOIN definition_versions AS v ON v.event = e.id
					WHERE e.type = 'definition.remove'
						AND EXISTS (SELECT 1 FROM json_each(v.doc, '$.words') WHERE value = ?1)
				)
			) ORDER BY id DESC`,
			wordId
		)
	).map(fromRow);

export type Verdict =
	| { ok: true; checked: number; head: Head }
	| { ok: false; id: number; problem: 'gap' | 'prev_hash' | 'hash' };

/**
 * Recomputes every hash from `from` to `to` (inclusive, default the whole log) and checks each
 * links to the one before: ok, or the first event that does not.
 */
export async function verifyChain(
	db: D1Database,
	range: { from?: number; to?: number } = {}
): Promise<Verdict> {
	const from = Math.max(1, range.from ?? 1);
	let prev: Head =
		from === 1
			? { id: 0, hash: GENESIS }
			: ((await first<Head>(db, 'SELECT id, hash FROM events WHERE id = ?', from - 1)) ?? {
					id: from - 1,
					hash: ''
				});
	let checked = 0;
	const to = range.to ?? Number.MAX_SAFE_INTEGER;
	for await (const rows of scan<EventRow>(db, `${SELECT} WHERE id <= ? AND {where}`, [to], {
		from
	})) {
		for (const r of rows) {
			if (r.id !== prev.id + 1 || prev.hash === '') return { ok: false, id: r.id, problem: 'gap' };
			if (r.prev_hash !== prev.hash) return { ok: false, id: r.id, problem: 'prev_hash' };
			const hash = await eventHash(r);
			if (hash !== r.hash) return { ok: false, id: r.id, problem: 'hash' };
			prev = { id: r.id, hash: r.hash };
			checked++;
		}
	}
	return { ok: true, checked, head: prev };
}
