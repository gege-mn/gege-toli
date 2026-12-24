import { dayOf } from '../../day.ts';
import { atLeast, ROLES, type Role, type SessionUser } from '../../session.ts';
import type { Basis, Status, Word } from '../../words.ts';
import { first } from '../db.ts';
import { EntryError } from '../entries.ts';
import { limitUser, type UserLimit } from '../auth/limits.ts';

export type EditorialErrorCode =
	/** The person may not do this, or not to this. */
	| 'forbidden'
	| 'not-found'
	/** The proposal or the input fails the checks; `problems` says how. */
	| 'invalid'
	/** The thing is not in a state that allows this (a decided suggestion, an open request…). */
	| 'state'
	/** The entry changed since the suggestion was written or accepted: look again. */
	| 'stale'
	/** It would change nothing. */
	| 'unchanged'
	/** The same person already has this open. */
	| 'duplicate'
	/** A second editor must be someone else. */
	| 'same-editor'
	/** Over a size limit. */
	| 'too-large'
	/** Too many of these in a short while: try again after `retryAfter` seconds. */
	| 'limited';

export class EditorialError extends Error {
	readonly code: EditorialErrorCode;
	readonly problems: string[];
	/** For `limited`: seconds until it may be tried again. */
	readonly retryAfter?: number;
	constructor(code: EditorialErrorCode, problems: string[] = [], retryAfter?: number) {
		super(problems.length > 0 ? `${code}: ${problems.join('; ')}` : code);
		this.code = code;
		this.problems = problems;
		if (retryAfter !== undefined) this.retryAfter = retryAfter;
	}
}

/** Counts one suggestion, comment or vote by the person, refusing past the limits of limits.ts. */
export async function limited(
	db: D1Database,
	action: UserLimit,
	me: Pick<SessionUser, 'id'>,
	options: Options = {}
): Promise<void> {
	const r = await limitUser(db, action, me.id, new Date(nowOf(options)));
	if (!r.ok) {
		throw new EditorialError('limited', [`too many (${action}) for now`], r.retryAfter);
	}
}

/** Runs `fn`, turning the entries layer's refusals into editorial ones. */
export async function entryErrors<T>(fn: () => Promise<T>): Promise<T> {
	try {
		return await fn();
	} catch (e) {
		if (e instanceof EntryError) {
			const code =
				e.code === 'conflict' ? 'stale' : e.code === 'not-found' ? 'not-found' : 'invalid';
			throw new EditorialError(code, e.problems);
		}
		throw e;
	}
}

export interface Options {
	/** The time of the change, ISO 8601; for tests. */
	now?: () => string;
}

export const nowOf = (options: Options = {}) => options.now?.() ?? new Date().toISOString();
/** The day a review is dated, Ulaanbaatar's. */
export const dateOf = (iso: string) => dayOf(iso);

export const LIMITS = {
	comment: 2000,
	evidence: 2000,
	/** A decision's or a direct action's own words. */
	words: 1000,
	// A proposal's fields, in characters (code points) and items. The longest in the data are a
	// court's name (over 80 letters, over 60 in English), a person's name written 22 ways and a
	// word misspelled 11.
	bichig: 200,
	roman: 250,
	cyrillic: 200,
	cyrillicForms: 40,
	short: 30,
	shortForms: 10,
	en: 200,
	misspellings: 32
} as const;

// Format characters (ZWJ, ZWSP, a byte-order mark, bidi marks, MVS) and the free variation
// selectors draw nothing: text of only these is as empty as text of only spaces.
const UNSEEN = /[\p{Cf}\p{White_Space}\u180B-\u180F]/gu;

/** Trimmed text within `max` characters, or null when empty; too long is refused. */
export function text(value: string | null | undefined, max: number, what: string): string | null {
	const t = (value ?? '').trim();
	if (t.replace(UNSEEN, '') === '') return null;
	if ([...t].length > max)
		throw new EditorialError('too-large', [`${what} is over ${max} characters`]);
	return t;
}

export function required(value: string | null | undefined, max: number, what: string): string {
	const t = text(value, max, what);
	if (t === null) throw new EditorialError('invalid', [`${what} is required`]);
	return t;
}

interface UserRow {
	id: number;
	role: string;
	name: string | null;
	terms_at: string | null;
	blocked_at: string | null;
}

export interface PersonRow {
	id: number;
	role: Role;
	blocked: boolean;
	/** The account was deleted: its address is gone, and it can never sign in again. */
	deleted: boolean;
}

export async function person(db: D1Database, id: number): Promise<PersonRow | null> {
	const row = await first<UserRow & { email: string | null }>(
		db,
		'SELECT id, role, name, terms_at, blocked_at, email FROM users WHERE id = ?',
		id
	);
	if (!row || !(ROLES as readonly string[]).includes(row.role)) return null;
	return {
		id: row.id,
		role: row.role as Role,
		blocked: row.blocked_at !== null,
		deleted: row.email === null
	};
}

/**
 * Whether the editor who asked for something that waits for a second editor
 * still stands behind it: still an editor, not blocked, the account not
 * deleted. A role kept by a deleted or blocked account must not carry a
 * request or an acceptance through.
 */
export const stillEditor = (p: PersonRow | null): p is PersonRow =>
	p !== null && !p.blocked && !p.deleted && atLeast(p.role, 'editor');

/**
 * The acting person as the database has them now: a session made before a demotion or a block
 * must not carry the old role. The passkey check is the session's and is kept.
 */
export async function acting(db: D1Database, user: SessionUser | null): Promise<SessionUser> {
	if (!user) throw new EditorialError('forbidden', ['not signed in']);
	const row = await first<UserRow>(
		db,
		'SELECT id, role, name, terms_at, blocked_at FROM users WHERE id = ?',
		user.id
	);
	if (!row || !(ROLES as readonly string[]).includes(row.role)) {
		throw new EditorialError('forbidden', ['no such person']);
	}
	if (row.blocked_at !== null) throw new EditorialError('forbidden', ['blocked']);
	return {
		...user,
		role: row.role as Role,
		ready: user.ready && row.name !== null && row.terms_at !== null
	};
}

/** Refuses unless `can` allows it; the message names the action. */
export function allow(ok: boolean, action: string): void {
	if (!ok) throw new EditorialError('forbidden', [`may not ${action}`]);
}

/** The review an editor's decision gives an entry of `status`: none while it is unreviewed. */
export const reviewFor = (
	status: Status,
	by: number,
	date: string,
	basis: Basis = 'reviewed'
): Word['review'] => (status === 'unreviewed' ? undefined : { by, date, basis });
