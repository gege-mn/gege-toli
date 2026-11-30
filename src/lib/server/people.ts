import type { Contributor } from '../contributors.ts';
import { dayOf } from '../day.ts';
import type { Profile } from '../people.ts';
import { ROLES, type Role } from '../session.ts';
import type { Status, Word } from '../words.ts';
import { all, first } from './db.ts';
import { EVENT_TYPES, type EventType } from '../events/event.ts';

/** A contributor as the public pages show them: a name only for those shown by it. */
export interface Person {
	id: number;
	name: NonNullable<Contributor['name']> | null;
}

interface PersonRow extends Record<string, unknown> {
	id: number;
	name: string | null;
	display: string;
}

/**
 * The people with these numbers, by number. Only `id`, `name` and `display` are read; someone
 * shown by their number, or without a name yet, has none, and so does a number with no row.
 */
export async function people(
	db: D1Database,
	ids: Iterable<number | null | undefined>
): Promise<Record<number, Person>> {
	const wanted = [...new Set([...ids].filter((id): id is number => Number.isInteger(id)))];
	const out: Record<number, Person> = {};
	for (const id of wanted) out[id] = { id, name: null };
	for (let i = 0; i < wanted.length; i += 100) {
		const chunk = wanted.slice(i, i + 100);
		const rows = await all<PersonRow>(
			db,
			`SELECT id, name, display FROM users WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const row of rows) {
			out[row.id] = {
				id: row.id,
				name:
					row.display === 'named' && row.name
						? (JSON.parse(row.name) as NonNullable<Contributor['name']>)
						: null
			};
		}
	}
	return out;
}

// What follows is the contributors' pages' own reading: simple counts from the event log
// and the entries' `review.by`, until the editorial domain keeps statistics of its own.

/** What a person has done, counted. */
export interface Tally {
	/** Their suggestions that were accepted. */
	accepted: number;
	/** Entries whose review names them. */
	reviews: number;
	/** Their events, but for the imports the dictionary began with. */
	changes: number;
}

export interface Listed extends Profile, Tally {}

/** An entry, as much of it as a list of work needs. */
export interface EntryRef {
	id: number;
	bichig: string;
	cyrillic: string;
	status: Status;
}

export interface Reviewed extends EntryRef {
	/** The day of the review, YYYY-MM-DD. */
	date: string;
}

export interface Work {
	/** The event's number. */
	id: number;
	at: string;
	type: EventType;
	entry: EntryRef | null;
	suggestion: number | null;
	/** Whom it was about: the person whose role changed, or whose changes were rolled back. */
	person: Person | null;
	role: { from: Role; to: Role } | null;
}

export interface RoleChange {
	id: number;
	at: string;
	from: Role;
	to: Role;
	by: Person;
}

export interface Paged<T> {
	items: T[];
	total: number;
	/** The page shown, from 1. */
	page: number;
	pages: number;
}

/**
 * Every type of event but the imports, which would bury everything else. Listed rather than
 * `type != 'word.import'`, so that `events_actor_type` gives a person's count from the index.
 */
const WORK_TYPES = EVENT_TYPES.filter((t) => t !== 'word.import');
const IN_WORK = `type IN (${WORK_TYPES.map((t) => `'${t}'`).join(', ')})`;

// Indexed by `words_review_by`; a query uses that index only with this very expression.
const REVIEW_BY = "json_extract(doc, '$.review.by')";

interface UserRow extends Record<string, unknown> {
	id: number;
	role: string;
	name: string | null;
	display: string;
	created_at: string;
}

const isRole = (value: unknown): value is Role => ROLES.includes(value as Role);

function profileOf(row: UserRow): Profile {
	if (row.display !== 'named' || !row.name) return { id: row.id, name: null };
	return {
		id: row.id,
		name: JSON.parse(row.name) as Profile['name'],
		role: isRole(row.role) ? row.role : 'contributor',
		joined: dayOf(row.created_at)
	};
}

const USER = 'SELECT id, role, name, display, created_at FROM users';

/** A contributor's public profile, or null for a number nobody has. */
export async function getProfile(db: D1Database, id: number): Promise<Profile | null> {
	const row = await first<UserRow>(db, `${USER} WHERE id = ?`, id);
	return row ? profileOf(row) : null;
}

type Counts = { id: number; n: number };

async function tallies(db: D1Database, id?: number): Promise<Map<number, Tally>> {
	const one = id !== undefined;
	const [accepted, reviews, changes] = await Promise.all([
		all<Counts>(
			db,
			`SELECT o.actor AS id, COUNT(*) AS n FROM events a
			 JOIN events o ON o.type = 'suggestion.open' AND o.suggestion_id = a.suggestion_id
			 WHERE a.type = 'suggestion.accept'${one ? ' AND o.actor = ?' : ''} GROUP BY o.actor`,
			...(one ? [id] : [])
		),
		all<Counts>(
			db,
			one
				? `SELECT ${REVIEW_BY} AS id, COUNT(*) AS n FROM words WHERE ${REVIEW_BY} = ?`
				: `SELECT ${REVIEW_BY} AS id, COUNT(*) AS n FROM words
				   WHERE ${REVIEW_BY} IS NOT NULL GROUP BY ${REVIEW_BY}`,
			...(one ? [id] : [])
		),
		all<Counts>(
			db,
			`SELECT actor AS id, COUNT(*) AS n FROM events WHERE ${IN_WORK}${one ? ' AND actor = ?' : ''}
			 GROUP BY actor`,
			...(one ? [id] : [])
		)
	]);
	const out = new Map<number, Tally>();
	const at = (who: number) => {
		let t = out.get(who);
		if (!t) out.set(who, (t = { accepted: 0, reviews: 0, changes: 0 }));
		return t;
	};
	for (const r of accepted) at(r.id).accepted = r.n;
	for (const r of reviews) if (r.id !== null && r.n > 0) at(r.id).reviews = r.n;
	for (const r of changes) at(r.id).changes = r.n;
	return out;
}

/** What one person has done. */
export async function tallyOf(db: D1Database, id: number): Promise<Tally> {
	return (await tallies(db, id)).get(id) ?? empty();
}

const empty = (): Tally => ({ accepted: 0, reviews: 0, changes: 0 });

const pageCount = (total: number, size: number) => Math.max(1, Math.ceil(total / size));

/**
 * Everyone who has done something, most first: accepted suggestions and reviews together,
 * then changes, then by number. The whole list is ranked in memory, which is fine while the
 * contributors are counted in hundreds.
 */
export async function listContributors(
	db: D1Database,
	{ page = 1, size = 48 }: { page?: number; size?: number } = {}
): Promise<Paged<Listed>> {
	const [rows, counted] = await Promise.all([all<UserRow>(db, USER), tallies(db)]);
	const listed = rows
		.map((row) => ({ ...profileOf(row), ...(counted.get(row.id) ?? empty()) }))
		.filter((p) => p.accepted + p.reviews + p.changes > 0)
		.sort(
			(a, b) =>
				b.accepted + b.reviews - (a.accepted + a.reviews) || b.changes - a.changes || a.id - b.id
		);
	return {
		items: listed.slice((page - 1) * size, page * size),
		total: listed.length,
		page,
		pages: pageCount(listed.length, size)
	};
}

interface WordDocRow extends Record<string, unknown> {
	doc: string;
}

const entryRef = (w: Word): EntryRef => ({
	id: w.id,
	bichig: w.bichig,
	cyrillic: w.cyrillic[0] ?? '',
	status: w.status
});

/** The entries whose review names this person, the latest review first. */
export async function reviewedBy(
	db: D1Database,
	id: number,
	{ page = 1, size = 24, total }: { page?: number; size?: number; total: number }
): Promise<Paged<Reviewed>> {
	const rows = await all<WordDocRow>(
		db,
		`SELECT doc FROM words WHERE ${REVIEW_BY} = ?
		 ORDER BY json_extract(doc, '$.review.date') DESC, id DESC LIMIT ? OFFSET ?`,
		id,
		size,
		(page - 1) * size
	);
	const items = rows.map((r) => {
		const w = JSON.parse(r.doc) as Word;
		return { ...entryRef(w), date: w.review?.date ?? '' };
	});
	return { items, total, page, pages: pageCount(total, size) };
}

interface EventRow extends Record<string, unknown> {
	id: number;
	at: string;
	actor: number;
	type: string;
	word_id: number | null;
	suggestion_id: number | null;
	subject: number | null;
	data: string;
}

async function entryRefs(db: D1Database, ids: number[]): Promise<Map<number, EntryRef>> {
	const out = new Map<number, EntryRef>();
	const unique = [...new Set(ids)];
	for (let i = 0; i < unique.length; i += 100) {
		const chunk = unique.slice(i, i + 100);
		const rows = await all<WordDocRow>(
			db,
			`SELECT doc FROM words WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const r of rows) {
			const w = JSON.parse(r.doc) as Word;
			out.set(w.id, entryRef(w));
		}
	}
	return out;
}

const roleOf = (data: unknown): { from: Role; to: Role } | null => {
	const { from, to } = (data ?? {}) as Record<string, unknown>;
	return isRole(from) && isRole(to) ? { from, to } : null;
};

/** What this person did, newest first, without the imports. */
export async function workOf(
	db: D1Database,
	id: number,
	{ page = 1, size = 24, total }: { page?: number; size?: number; total: number }
): Promise<Paged<Work>> {
	const rows = await all<EventRow>(
		db,
		// The page of ids is read from `events_actor_type` alone. Without the `+`, SQLite walks
		// `events_actor` backwards to skip the sort, and reads every import of someone with fewer
		// changes than the page asks for.
		`SELECT id, at, actor, type, word_id, suggestion_id, subject, data FROM events
		 WHERE id IN (SELECT id FROM events WHERE actor = ? AND ${IN_WORK}
		              ORDER BY +id DESC LIMIT ? OFFSET ?)
		 ORDER BY id DESC`,
		id,
		size,
		(page - 1) * size
	);
	const parsed = rows.map((r) => ({ ...r, data: JSON.parse(r.data) as unknown }));
	const about = (r: (typeof parsed)[number]) =>
		r.type === 'rollback'
			? ((r.data as { of?: unknown }).of as number | undefined)
			: (r.subject ?? undefined);
	const [entries, persons] = await Promise.all([
		entryRefs(
			db,
			parsed.flatMap((r) => (r.word_id === null ? [] : [r.word_id]))
		),
		people(db, parsed.map(about))
	]);
	const items = parsed.map((r): Work => {
		const whom = about(r);
		return {
			id: r.id,
			at: r.at,
			type: r.type as EventType,
			entry: r.word_id === null ? null : (entries.get(r.word_id) ?? null),
			suggestion: r.suggestion_id,
			person: whom === undefined ? null : (persons[whom] ?? null),
			role: r.type === 'role.change' ? roleOf(r.data) : null
		};
	});
	return { items, total, page, pages: pageCount(total, size) };
}

/** Every change of this person's role, oldest first, and who made it. */
export async function roleHistory(db: D1Database, id: number): Promise<RoleChange[]> {
	const rows = await all<EventRow>(
		db,
		`SELECT id, at, actor, type, word_id, suggestion_id, subject, data FROM events
		 WHERE subject = ? AND type = 'role.change' ORDER BY id`,
		id
	);
	const by = await people(
		db,
		rows.map((r) => r.actor)
	);
	return rows.flatMap((r) => {
		const role = roleOf(JSON.parse(r.data));
		return role
			? [{ id: r.id, at: r.at, ...role, by: by[r.actor] ?? { id: r.actor, name: null } }]
			: [];
	});
}

/** A day's reviews by one person, counted by where the entries stand now. */
export interface ReviewDay {
	/** YYYY-MM-DD. */
	date: string;
	count: number;
	ruled: number;
	rejected: number;
}

/** The days this person reviewed entries on, the latest first, each counted. */
export async function reviewDays(db: D1Database, id: number): Promise<ReviewDay[]> {
	const rows = await all<{ date: string | null; status: string; n: number }>(
		db,
		`SELECT json_extract(doc, '$.review.date') AS date, status, COUNT(*) AS n FROM words
		 WHERE ${REVIEW_BY} = ? GROUP BY date, status`,
		id
	);
	const days = new Map<string, ReviewDay>();
	for (const r of rows) {
		if (!r.date) continue;
		let day = days.get(r.date);
		if (!day) days.set(r.date, (day = { date: r.date, count: 0, ruled: 0, rejected: 0 }));
		day.count += r.n;
		if (r.status === 'ruled') day.ruled += r.n;
		if (r.status === 'rejected') day.rejected += r.n;
	}
	return [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
}
