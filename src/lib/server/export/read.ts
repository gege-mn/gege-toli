import type { DefinitionDoc, DefinitionVersion } from '../../definitions.ts';
import type { DefinitionEvent } from '../../events/changes.ts';
import { GENESIS } from '../../events/hash.ts';
import type { Word } from '../../words.ts';
import { all, first } from '../db.ts';
import { DEFINITION_CHANGES, typesIn } from '../events.ts';
import type { UserRow } from './contributors.ts';
import type { EventRow } from './events.ts';
import { compareWords } from './shards.ts';

/** The last event an export holds: everything is read as it stood just after it. */
export interface ExportHead {
	id: number;
	hash: string;
	at: string | null;
}

/** Rows per query: the export reads a whole table in few of D1's 1,000 queries a run. */
const PAGE_SIZE = 2000;

export async function exportHead(db: D1Database): Promise<ExportHead> {
	const row = await first<{ id: number; hash: string; at: string }>(
		db,
		'SELECT id, hash, at FROM events ORDER BY id DESC LIMIT 1'
	);
	return row ?? { id: 0, hash: GENESIS, at: null };
}

/**
 * An entry changed while the export read past where it now belongs, so the files would not be
 * the log's state at one event; reading again from the start puts it right.
 */
export class Moved extends Error {
	constructor(id: number) {
		super(`entry ${id} changed while it was being exported`);
	}
}

/** How many entries changed during one read the export follows up one by one, at most. */
const LATE_LOOKUPS = 50;

// An entry's doc as of the head: that of its last word.* event at or before it, or NULL for an
// entry created after it. Every word.* event carries the whole entry as `data.doc`.
const AS_OF = `SELECT data FROM events
	WHERE word_id = w.id AND id <= ?1 AND type LIKE 'word.%' ORDER BY id DESC LIMIT 1`;

const docOf = (data: string | null) =>
	data === null ? null : ((JSON.parse(data) as { doc: Word }).doc ?? null);

/**
 * Every entry as of `head`, in file order (bichig, then id), a page at a time. An entry changed
 * after the head is read from the log as it was then, and one created after it is left out. Throws
 * `Moved` when an entry changed mid-read and now belongs before what was already yielded.
 */
export async function* wordsAsOf(
	db: D1Database,
	head: ExportHead,
	size = PAGE_SIZE
): AsyncGenerator<Word[]> {
	const late = await all<{ id: number; data: string | null }>(
		db,
		`SELECT w.id, (${AS_OF}) AS data FROM words w WHERE w.last_event > ?1`,
		head.id
	);
	const known = new Set(late.map((r) => r.id));
	const pending = late
		.map((r) => docOf(r.data))
		.filter((w): w is Word => w !== null)
		.sort(compareWords);
	let lookups = 0;
	let last: Word | null = null;
	let cursor: { bichig: string; id: number } = { bichig: '', id: 0 };

	for (;;) {
		const rows = await all<{ id: number; bichig: string; doc: string; last_event: number }>(
			db,
			`SELECT id, bichig, doc, last_event FROM words
			 WHERE (bichig, id) > (?, ?) ORDER BY bichig, id LIMIT ?`,
			cursor.bichig,
			cursor.id,
			size
		);
		const out: Word[] = [];
		const emit = (w: Word) => {
			// D1 orders by UTF-8 bytes and the files by UTF-16 units; they agree on all of Unicode's
			// first plane, which is all bichig uses. If they ever disagree, the export stops here.
			if (last && compareWords(last, w) >= 0) {
				throw new Error(`entry ${w.id} comes out of order after entry ${last.id}`);
			}
			out.push(w);
			last = w;
		};
		for (const row of rows) {
			let word: Word | null = null;
			if (row.last_event <= head.id) word = JSON.parse(row.doc) as Word;
			else if (!known.has(row.id)) {
				if (++lookups > LATE_LOOKUPS) throw new Moved(row.id);
				known.add(row.id);
				const r = await first<{ data: string | null }>(
					db,
					`SELECT (${AS_OF}) AS data FROM words w WHERE w.id = ?2`,
					head.id,
					row.id
				);
				const then = docOf(r?.data ?? null);
				if (then) {
					if (last && compareWords(then, last) <= 0) throw new Moved(row.id);
					const at = pending.findIndex((p) => compareWords(then, p) < 0);
					pending.splice(at < 0 ? pending.length : at, 0, then);
				}
			}
			if (word) {
				while (pending.length > 0 && compareWords(pending[0], word) < 0) {
					emit(pending.shift() as Word);
				}
				emit(word);
			}
		}
		if (rows.length < size) {
			// One that changed during the read and moved behind it was never met: read again.
			const changed = await all<{ id: number }>(
				db,
				'SELECT id FROM words WHERE last_event > ?',
				head.id
			);
			for (const r of changed) if (!known.has(r.id)) throw new Moved(r.id);
			for (const w of pending.splice(0)) emit(w);
			if (out.length > 0) yield out;
			return;
		}
		if (out.length > 0) yield out;
		const end = rows[rows.length - 1];
		cursor = { bichig: end.bichig, id: end.id };
	}
}

const EVENT_COLUMNS =
	'id, at, actor, type, word_id, suggestion_id, subject, data, reason, prev_hash, hash';

/** The events up to and including `head`, in id order, a page at a time. */
export async function* eventsTo(
	db: D1Database,
	head: ExportHead,
	size = PAGE_SIZE
): AsyncGenerator<EventRow[]> {
	let after = 0;
	while (after < head.id) {
		const rows = await all<EventRow>(
			db,
			`SELECT ${EVENT_COLUMNS} FROM events WHERE id > ? AND id <= ? ORDER BY id LIMIT ?`,
			after,
			head.id,
			size
		);
		if (rows.length === 0) return;
		yield rows;
		after = rows[rows.length - 1].id;
	}
}

/** Versions of definitions per query: each may be some 40 KB, where an entry is a few hundred bytes. */
const CHANGES_PAGE = 200;

/** A version made by an event, and what that event says of it. */
export interface MadeVersion {
	event: DefinitionEvent;
	made: DefinitionVersion;
}

/**
 * The versions of definitions made by the events up to and including `head`, in the order of the
 * events, a page at a time. One from before the log has no event, and is not among them.
 */
export async function* changesTo(
	db: D1Database,
	head: ExportHead,
	size = CHANGES_PAGE
): AsyncGenerator<MadeVersion[]> {
	let after = 0;
	for (;;) {
		const rows = await all<{
			n: number;
			version: number;
			event: number;
			writers: string;
			doc: string;
			type: string | null;
			data: string | null;
		}>(
			db,
			`SELECT v.n, v.version, v.event, v.writers, v.doc, e.type, e.data
			 FROM definition_versions v LEFT JOIN events e ON e.id = v.event
			 WHERE v.event > ? AND v.event <= ? ORDER BY v.event LIMIT ?`,
			after,
			head.id,
			size
		);
		if (rows.length > 0) {
			yield rows.map(({ n, version, event, writers, doc, type, data }) => {
				if (type === null || data === null) throw new Error(`event ${event} is not in the log`);
				const said = JSON.parse(data) as Pick<DefinitionEvent, 'n' | 'version' | 'sha256'>;
				return {
					event: { ...said, id: event, type },
					made: {
						...(JSON.parse(doc) as DefinitionDoc),
						n,
						version,
						writers: JSON.parse(writers) as number[]
					}
				};
			});
		}
		if (rows.length < size) return;
		after = rows[rows.length - 1].event;
	}
}

/** How many `definition.*` events there are up to and including `head`. */
export async function countChanges(db: D1Database, head: ExportHead): Promise<number> {
	const row = await first<{ n: number }>(
		db,
		`SELECT COUNT(*) AS n FROM events WHERE type IN ${typesIn(DEFINITION_CHANGES)} AND id <= ?`,
		head.id
	);
	return row?.n ?? 0;
}

/** Every user, by number; only the columns the export may read. */
export async function readUsers(db: D1Database, size = PAGE_SIZE): Promise<UserRow[]> {
	const out: UserRow[] = [];
	let after = 0;
	for (;;) {
		const rows = await all<UserRow & Record<string, unknown>>(
			db,
			'SELECT id, name, display FROM users WHERE id > ? ORDER BY id LIMIT ?',
			after,
			size
		);
		out.push(...rows.map(({ id, name, display }) => ({ id, name, display })));
		if (rows.length < size) return out;
		after = rows[rows.length - 1].id;
	}
}
