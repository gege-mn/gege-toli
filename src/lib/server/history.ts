import { dayOf } from '../day.ts';
import { diffWords } from '../diff.ts';
import type { EntryLink, EventView } from '../history.ts';
import { formatEvent, type EventType } from '../events/event.ts';
import { eventHash, GENESIS, hashInput } from '../events/hash.ts';
import type { Role } from '../session.ts';
import type { Word } from '../words.ts';
import { all, first } from './db.ts';
import {
	entriesByBichig,
	entriesReplacedBy,
	getEntries,
	getEntry,
	history,
	type Entry
} from './entries.ts';
import {
	COLUMNS,
	recentEvents,
	WORD_CHANGES,
	WORD_EVENTS,
	type EventRow,
	type StoredEvent
} from './events.ts';
import { publicEvent } from './export/events.ts';
import { people, type Person } from './people.ts';

const docOf = (e: StoredEvent): Word | null => {
	const data = e.data as { doc?: Word } | null;
	return (WORD_EVENTS as readonly string[]).includes(e.type) && data?.doc ? data.doc : null;
};

function view(e: StoredEvent, before: Word | null | undefined): EventView {
	const data = (e.data ?? {}) as Record<string, unknown>;
	const doc = docOf(e);
	const out: EventView = {
		id: e.id,
		at: e.at,
		type: e.type,
		actor: e.actor,
		wordId: e.wordId,
		suggestionId: e.suggestionId,
		subject: e.subject,
		reason: e.reason,
		prevHash: e.prevHash,
		hash: e.hash
	};
	if (doc && before !== undefined) out.changes = diffWords(before, doc);
	if (e.type === 'word.split' && typeof data.into === 'number') out.into = data.into;
	if (e.type === 'word.create' && typeof data.from === 'number') out.from = data.from;
	if (e.type === 'role.change') out.role = { from: data.from as Role, to: data.to as Role };
	if (e.type === 'suggestion.reject' && typeof data.code === 'string') out.code = data.code;
	return out;
}

const entryLink = ({ word }: Entry): EntryLink => ({
	id: word.id,
	bichig: word.bichig,
	roman: word.roman,
	cyrillic: word.cyrillic,
	status: word.status
});

async function links(db: D1Database, ids: Iterable<number | null | undefined>) {
	const wanted = [...ids].filter((id): id is number => typeof id === 'number');
	const found = await getEntries(db, wanted);
	return Object.fromEntries([...found].map(([id, entry]) => [id, entryLink(entry)])) as Record<
		number,
		EntryLink
	>;
}

const actorsOf = (events: readonly EventView[]) =>
	events.flatMap((e) => [e.actor, e.subject]).filter((id): id is number => id !== null);

/** Every event of an entry, newest first, each with what it changed from the state before it. */
export async function entryHistory(db: D1Database, id: number) {
	const events = await history(db, id);
	let before: Word | null = null;
	const views: EventView[] = [];
	for (const e of [...events].reverse()) {
		views.push(view(e, before));
		before = docOf(e) ?? before;
	}
	views.reverse();
	const related = views.flatMap((v) => [v.into, v.from]);
	return {
		events: views,
		people: await people(db, actorsOf(views)),
		entries: await links(db, related)
	};
}

export const CHANGE_FILTERS = ['all', 'entries', 'suggestions', 'roles'] as const;
export type ChangeFilter = (typeof CHANGE_FILTERS)[number];

/** What each filter of `/changes` lists. The import is the seed of the dictionary, not a change. */
const FILTER_TYPES: Readonly<Record<ChangeFilter, readonly EventType[]>> = {
	entries: [...WORD_CHANGES, 'rollback'],
	suggestions: [
		'suggestion.open',
		'suggestion.propose',
		'suggestion.accept',
		'suggestion.reject',
		'suggestion.withdraw'
	],
	roles: ['role.change'],
	all: [
		'word.create',
		'word.edit',
		'word.split',
		'rollback',
		'suggestion.open',
		'suggestion.propose',
		'suggestion.accept',
		'suggestion.reject',
		'suggestion.withdraw',
		'role.change'
	]
};

const SELECT = `SELECT ${COLUMNS.join(', ')} FROM events`;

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
 * The latest changes of a kind, newest first, before an event (a cursor). One read per type,
 * each on `(type, id)`, so that the imports ahead of them are never scanned.
 */
export async function recentChanges(
	db: D1Database,
	options: { filter?: ChangeFilter; before?: number | null; limit?: number } = {}
) {
	const types = FILTER_TYPES[options.filter ?? 'all'];
	const limit = Math.max(1, Math.min(options.limit ?? 30, 200));
	const before = options.before ?? Number.MAX_SAFE_INTEGER;
	const results = await db.batch<EventRow>(
		types.map((type) =>
			db
				.prepare(`${SELECT} WHERE type = ? AND id < ? ORDER BY id DESC LIMIT ?`)
				.bind(type, before, limit + 1)
		)
	);
	const rows = results.flatMap((r) => r.results).sort((a, b) => b.id - a.id);
	const events = rows.slice(0, limit).map(fromRow);
	const next = rows.length > limit ? (events.at(-1)?.id ?? null) : null;

	// Each change to an entry is shown against the state before it.
	const withDoc = events.filter((e) => docOf(e) && e.wordId !== null);
	const prior =
		withDoc.length === 0
			? []
			: await db.batch<{ data: string }>(
					withDoc.map((e) =>
						db
							.prepare(
								`SELECT data FROM events WHERE word_id = ? AND id < ?
								AND type IN (${WORD_EVENTS.map(() => '?').join(', ')}) ORDER BY id DESC LIMIT 1`
							)
							.bind(e.wordId, e.id, ...WORD_EVENTS)
					)
				);
	const befores = new Map(
		withDoc.map((e, i) => {
			const row = prior[i]?.results[0];
			return [e.id, row ? ((JSON.parse(row.data) as { doc: Word }).doc ?? null) : null];
		})
	);
	const views = events.map((e) => view(e, docOf(e) ? (befores.get(e.id) ?? null) : undefined));
	return {
		events: views,
		next,
		people: await people(db, actorsOf(views)),
		entries: await links(
			db,
			views.flatMap((v) => [v.wordId, v.into, v.from])
		)
	};
}

/** The log itself, newest first: every event, imports too, with who made each and its entry. */
export async function logPage(db: D1Database, before: number | null, limit = 50) {
	const page = await recentEvents(db, { before, limit });
	const views = page.items.map((e) => view(e, undefined));
	return {
		events: views,
		next: page.next,
		people: await people(db, actorsOf(views)),
		entries: await links(
			db,
			views.map((v) => v.wordId)
		)
	};
}

/** The import the dictionary began with: one event per entry, shown as one. */
export interface Foundation {
	/** How many entries it brought in. */
	count: number;
	/** When, and who did it. */
	at: string;
	actor: Person;
	/** Its first and last events. */
	first: number;
	last: number;
}

/**
 * The import, read from its first and last events alone. Only the seed writes `word.import`, as
 * events 1 to n in file order, so the ids between them are all imports and no count need scan
 * them.
 */
export async function foundation(db: D1Database): Promise<Foundation | null> {
	const edge = (order: 'ASC' | 'DESC') =>
		first<{ id: number; at: string; actor: number }>(
			db,
			`SELECT id, at, actor FROM events WHERE type = 'word.import' ORDER BY id ${order} LIMIT 1`
		);
	const [start, end] = await Promise.all([edge('ASC'), edge('DESC')]);
	if (!start || !end) return null;
	const by = await people(db, [start.actor]);
	return {
		count: end.id - start.id + 1,
		at: start.at,
		actor: by[start.actor] ?? { id: start.actor, name: null },
		first: start.id,
		last: end.id
	};
}

/** How the import splits: its entries that are now rejected spellings, and the words the rest are. */
export async function foundingSplit(
	db: D1Database,
	start: Foundation
): Promise<{ words: number; rejected: number }> {
	const row = await first<{ n: number }>(
		db,
		`SELECT COUNT(*) AS n FROM words w WHERE w.status = 'rejected' AND EXISTS
		 (SELECT 1 FROM events e WHERE e.word_id = w.id AND e.type = 'word.import')`
	);
	const rejected = row?.n ?? 0;
	return { words: start.count - rejected, rejected };
}

/** A day's reviews by one person, as the data the dictionary began with holds them. */
export interface FoundingReview {
	date: string;
	by: Person;
	count: number;
}

/**
 * The reviews the dictionary began with, by day and reviewer, the latest first: those its
 * entries carry from before the import, which no event of the site made.
 */
export async function reviewsBefore(db: D1Database, start: Foundation): Promise<FoundingReview[]> {
	const rows = await all<{ date: string; by: number; n: number }>(
		db,
		`SELECT json_extract(doc, '$.review.date') AS date, json_extract(doc, '$.review.by') AS by,
		        COUNT(*) AS n
		 FROM words WHERE json_extract(doc, '$.review.by') IS NOT NULL
		   AND json_extract(doc, '$.review.date') <= ?
		 GROUP BY date, by ORDER BY date DESC, by`,
		dayOf(start.at)
	);
	const named = await people(db, [...new Set(rows.map((r) => r.by))]);
	return rows.map((r) => ({
		date: r.date,
		by: named[r.by] ?? { id: r.by, name: null },
		count: r.n
	}));
}

/** One event as it stands in the export, with the exact text its hash covers, checked. */
export async function logEvent(db: D1Database, id: number) {
	const row = await first<EventRow>(db, `${SELECT} WHERE id = ?`, id);
	if (!row) return null;
	const [prev, next] = await Promise.all([
		first<{ id: number; hash: string }>(
			db,
			'SELECT id, hash FROM events WHERE id < ? ORDER BY id DESC LIMIT 1',
			id
		),
		first<{ id: number }>(db, 'SELECT id FROM events WHERE id > ? ORDER BY id LIMIT 1', id)
	]);
	const expectedPrev = prev?.hash ?? GENESIS;
	const event = view(fromRow(row), undefined);
	return {
		event,
		/** The line of `data/events/<YYYY-MM>.jsonl` that holds it. */
		line: formatEvent(publicEvent(row)),
		/** Exactly what is hashed, invisible characters and all. */
		input: hashInput(row),
		hashMatches: (await eventHash(row)) === row.hash,
		linkMatches: expectedPrev === row.prev_hash,
		/** The events either side of it, to step through the log. */
		prevId: prev?.id ?? null,
		nextId: next?.id ?? null,
		people: await people(db, actorsOf([event])),
		entries: await links(db, [event.wordId])
	};
}

/**
 * What the entry page shows beside the entry: its replacement, the rejected entries it
 * replaced, its homographs, its reviewer.
 */
export async function entryContext(db: D1Database, entry: Entry) {
	const { word } = entry;
	const replacement = word.replacedBy ? await getEntry(db, word.replacedBy) : null;
	// A chain is followed one step further, so a link never lands on another rejected entry
	// without saying where that one went.
	const onward =
		replacement?.word.status === 'rejected' && replacement.word.replacedBy
			? await getEntry(db, replacement.word.replacedBy)
			: null;
	const homographs = (await entriesByBichig(db, word.bichig))
		.filter((e) => e.word.id !== word.id)
		.map(entryLink);
	// A spelling address that names an entry and the rejected one it replaced goes to the
	// entry, so the entry names what it replaced.
	const replaces = (await entriesReplacedBy(db, word.id)).map(entryLink);
	return {
		replacement: replacement ? entryLink(replacement) : null,
		onward: onward ? entryLink(onward) : null,
		replaces,
		homographs,
		people: await people(db, [word.review?.by])
	};
}

export type { EntryLink, EventView, Person };
