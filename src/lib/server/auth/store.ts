import type { AuthenticatorTransport } from '@simplewebauthn/server';
import type { Contributor } from '../../contributors.ts';
import type { Role } from '../../session.ts';
import { all, first, run } from '../db.ts';
import { challengeExpiresAt, sessionExpiresAt } from './cookies.ts';
import { randomToken, sha256Hex } from './crypto.ts';
import { SIGNIN_MINUTES } from './mail.ts';
import type { StoredPasskey } from './passkeys.ts';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** A session is written again only when it was last renewed this long ago, not on every request. */
export const SESSION_RENEW_MS = DAY;

const iso = (d: Date) => d.toISOString();

// Users

export interface UserRow {
	id: number;
	email: string | null;
	role: Role;
	name: string | null;
	display: 'named' | 'numbered';
	terms_at: string | null;
	created_at: string;
	blocked_at: string | null;
	blocked_reason: string | null;
}

const USER_COLUMNS = [
	'id',
	'email',
	'role',
	'name',
	'display',
	'terms_at',
	'created_at',
	'blocked_at',
	'blocked_reason'
] as const satisfies readonly (keyof UserRow)[];
const USER = USER_COLUMNS.join(', ');

export const getUser = (db: D1Database, id: number) =>
	first<UserRow>(db, `SELECT ${USER} FROM users WHERE id = ?`, id);

/** `email` must already be normalized (`normalizeEmail`). */
export const findUserByEmail = (db: D1Database, email: string) =>
	first<UserRow>(db, `SELECT ${USER} FROM users WHERE email = ?`, email);

/**
 * The person with this address, made the next contributor if there is none.
 * Two sign-ins racing for the same new address get the same row.
 */
export async function findOrCreateUser(
	db: D1Database,
	email: string,
	now = new Date()
): Promise<{ user: UserRow; created: boolean }> {
	const made = await first<{ id: number }>(
		db,
		'INSERT INTO users (email, created_at) VALUES (?, ?) ON CONFLICT (email) DO NOTHING RETURNING id',
		email,
		iso(now)
	);
	const user = await findUserByEmail(db, email);
	if (!user) throw new Error('a user row vanished as it was made');
	return { user, created: made !== null };
}

export const parseName = (text: string | null): Contributor['name'] | null =>
	text ? (JSON.parse(text) as Contributor['name']) : null;

/** An editor's name once it has been checked: it changes only with proof (`name-requests.ts`). */
export const NAME_LOCKED = "role = 'editor' AND name IS NOT NULL AND verified IS NOT NULL";

/**
 * Sets the person's name unless it is locked, and says whether it did. A check is of the name it
 * was made of: another name is an unchecked one.
 */
export async function setUserName(
	db: D1Database,
	id: number,
	name: NonNullable<Contributor['name']>
): Promise<boolean> {
	const value = JSON.stringify(name);
	const { meta } = await run(
		db,
		`UPDATE users SET name = ?, verified = CASE WHEN name = ? THEN verified END
		WHERE id = ? AND NOT (${NAME_LOCKED})`,
		value,
		value,
		id
	);
	return meta.changes > 0;
}

export const setUserDisplay = (db: D1Database, id: number, display: 'named' | 'numbered') =>
	run(db, 'UPDATE users SET display = ? WHERE id = ?', display, id);

export const setTermsAccepted = (db: D1Database, id: number, now = new Date()) =>
	run(db, 'UPDATE users SET terms_at = ? WHERE id = ? AND terms_at IS NULL', iso(now), id);

/**
 * Blocks a person: they keep their number, name and history but can no longer
 * sign in, and every session and passkey challenge they hold ends now. The
 * owner cannot be blocked. Who may block whom is the editorial domain's to check.
 */
export async function blockUser(
	db: D1Database,
	id: number,
	reason: string | null,
	now = new Date()
): Promise<boolean> {
	const [update] = await db.batch([
		db
			.prepare(
				"UPDATE users SET blocked_at = ?, blocked_reason = ? WHERE id = ? AND role != 'owner' AND blocked_at IS NULL"
			)
			.bind(iso(now), reason, id),
		db
			.prepare(
				'DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND blocked_at IS NOT NULL)'
			)
			.bind(id, id),
		db
			.prepare(
				'DELETE FROM challenges WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND blocked_at IS NOT NULL)'
			)
			.bind(id, id)
	]);
	return update.meta.changes > 0;
}

export async function unblockUser(db: D1Database, id: number): Promise<boolean> {
	const result = await run(
		db,
		'UPDATE users SET blocked_at = NULL, blocked_reason = NULL WHERE id = ? AND blocked_at IS NOT NULL',
		id
	);
	return result.meta.changes > 0;
}

// Sign-in links

/** Makes a sign-in token for an address; only its SHA-256 is kept. */
export async function createLoginToken(db: D1Database, email: string, now = new Date()) {
	const token = randomToken();
	const hash = await sha256Hex(token);
	await run(
		db,
		'INSERT INTO login_tokens (id, email, created_at, expires_at) VALUES (?, ?, ?, ?)',
		hash,
		email,
		iso(now),
		iso(new Date(now.getTime() + SIGNIN_MINUTES * MINUTE))
	);
	return { token, hash };
}

/**
 * Uses a sign-in token up, returning its address. One statement marks it used
 * only if it is unused and unexpired, so of two clicks racing, one wins.
 */
export async function consumeLoginToken(
	db: D1Database,
	token: string,
	now = new Date()
): Promise<string | null> {
	const row = await first<{ email: string }>(
		db,
		'UPDATE login_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL AND expires_at > ? RETURNING email',
		iso(now),
		await sha256Hex(token),
		iso(now)
	);
	return row?.email ?? null;
}

/** Whether a sign-in token would still work, without using it. */
export async function peekLoginToken(db: D1Database, token: string, now = new Date()) {
	const row = await first<{ n: number }>(
		db,
		'SELECT 1 AS n FROM login_tokens WHERE id = ? AND used_at IS NULL AND expires_at > ?',
		await sha256Hex(token),
		iso(now)
	);
	return row !== null;
}

// Sessions

export interface SessionRow {
	id: string;
	user_id: number;
	created_at: string;
	expires_at: string;
	seen_at: string;
	passkey_at: string | null;
}

/** Opens a session; the token goes in the cookie, its SHA-256 in the table. */
export async function createSession(db: D1Database, userId: number, now = new Date()) {
	const token = randomToken();
	const id = await sha256Hex(token);
	await run(
		db,
		'INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at) VALUES (?, ?, ?, ?, ?)',
		id,
		userId,
		iso(now),
		sessionExpiresAt(now),
		iso(now)
	);
	return { token, id };
}

export type SessionWithUser = SessionRow & { user: UserRow };

/** The live session a cookie's token opens, with its person; an expired one is deleted. */
export async function findSession(
	db: D1Database,
	token: string,
	now = new Date()
): Promise<SessionWithUser | null> {
	const id = await sha256Hex(token);
	const row = await first<SessionRow & Record<string, unknown>>(
		db,
		`SELECT s.id, s.user_id, s.created_at, s.expires_at, s.seen_at, s.passkey_at,
			${USER_COLUMNS.map((c) => `u.${c} AS user_${c}`).join(', ')}
		FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
		id
	);
	if (!row) return null;
	if (row.expires_at <= iso(now)) {
		await deleteSession(db, id);
		return null;
	}
	const user = Object.fromEntries(
		USER_COLUMNS.map((c) => [c, row[`user_${c}`]])
	) as unknown as UserRow;
	const { user_id, created_at, expires_at, seen_at, passkey_at } = row;
	return { id, user_id, created_at, expires_at, seen_at, passkey_at, user };
}

/**
 * Pushes a session's end 30 days on from now, but only when it was last
 * renewed a day ago or more, so most requests write nothing. Returns whether it did.
 */
export async function renewSession(db: D1Database, session: SessionRow, now = new Date()) {
	if (now.getTime() - Date.parse(session.seen_at) < SESSION_RENEW_MS) return false;
	const result = await run(
		db,
		'UPDATE sessions SET seen_at = ?, expires_at = ? WHERE id = ?',
		iso(now),
		sessionExpiresAt(now),
		session.id
	);
	return result.meta.changes > 0;
}

export const deleteSession = (db: D1Database, id: string) =>
	run(db, 'DELETE FROM sessions WHERE id = ?', id);

export const deleteUserSessions = (db: D1Database, userId: number) =>
	run(db, 'DELETE FROM sessions WHERE user_id = ?', userId);

export const markSessionPasskey = (db: D1Database, sessionId: string, now = new Date()) =>
	run(db, 'UPDATE sessions SET passkey_at = ? WHERE id = ?', iso(now), sessionId);

// Passkeys

export const PASSKEY_NAME_MAX = 60;

export interface PasskeyInfo {
	id: string;
	name: string | null;
	transports: AuthenticatorTransport[] | null;
	createdAt: string;
	usedAt: string | null;
}

interface PasskeyRow {
	id: string;
	user_id: number;
	public_key: string;
	counter: number;
	transports: string | null;
	name: string | null;
	created_at: string;
	used_at: string | null;
}

const transportsOf = (text: string | null) =>
	text ? (JSON.parse(text) as AuthenticatorTransport[]) : null;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F]/g;

/** A passkey's name as typed: trimmed, one line, at most 60 characters; empty is none. */
export function passkeyName(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const name = raw.normalize('NFC').replace(CONTROL, ' ').trim();
	return name ? Array.from(name).slice(0, PASSKEY_NAME_MAX).join('').trim() : null;
}

/** Stores a registered passkey; false when that credential is already stored. */
export async function addPasskey(
	db: D1Database,
	userId: number,
	passkey: StoredPasskey,
	name: string | null,
	now = new Date()
): Promise<boolean> {
	const result = await run(
		db,
		`INSERT INTO passkeys (id, user_id, public_key, counter, transports, name, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`,
		passkey.id,
		userId,
		passkey.publicKey,
		passkey.counter,
		passkey.transports ? JSON.stringify(passkey.transports) : null,
		name,
		iso(now)
	);
	return result.meta.changes > 0;
}

export async function listPasskeys(db: D1Database, userId: number): Promise<PasskeyInfo[]> {
	const rows = await all<PasskeyRow>(
		db,
		'SELECT * FROM passkeys WHERE user_id = ? ORDER BY created_at, id',
		userId
	);
	return rows.map((r) => ({
		id: r.id,
		name: r.name,
		transports: transportsOf(r.transports),
		createdAt: r.created_at,
		usedAt: r.used_at
	}));
}

/** The person's passkey with this credential id, as the ceremony needs it. */
export async function getPasskey(
	db: D1Database,
	userId: number,
	id: string
): Promise<StoredPasskey | null> {
	const row = await first<PasskeyRow>(
		db,
		'SELECT * FROM passkeys WHERE id = ? AND user_id = ?',
		id,
		userId
	);
	return row
		? {
				id: row.id,
				publicKey: row.public_key,
				counter: row.counter,
				transports: transportsOf(row.transports)
			}
		: null;
}

export async function countPasskeys(db: D1Database, userId: number) {
	const row = await first<{ n: number }>(
		db,
		'SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?',
		userId
	);
	return row?.n ?? 0;
}

export async function renamePasskey(db: D1Database, userId: number, id: string, name: unknown) {
	const result = await run(
		db,
		'UPDATE passkeys SET name = ? WHERE id = ? AND user_id = ?',
		passkeyName(name),
		id,
		userId
	);
	return result.meta.changes > 0;
}

export async function deletePasskey(db: D1Database, userId: number, id: string) {
	const result = await run(db, 'DELETE FROM passkeys WHERE id = ? AND user_id = ?', id, userId);
	return result.meta.changes > 0;
}

/**
 * Records a passkey's use. The counter only moves forward (authenticators
 * that keep none report 0 each time), so a replay that raced past the
 * signature check by reading the old counter is still refused here.
 */
export async function usePasskey(
	db: D1Database,
	userId: number,
	id: string,
	counter: number,
	now = new Date()
): Promise<boolean> {
	const result = await run(
		db,
		`UPDATE passkeys SET counter = ?, used_at = ?
		WHERE id = ? AND user_id = ? AND (counter < ? OR (counter = 0 AND ? = 0))`,
		counter,
		iso(now),
		id,
		userId,
		counter,
		counter
	);
	return result.meta.changes > 0;
}

// Passkey challenges

export type ChallengePurpose = 'register' | 'authenticate';

/** Keeps a ceremony's challenge for five minutes; its id goes in the challenge cookie. */
export async function createChallenge(
	db: D1Database,
	input: { userId: number | null; challenge: string; purpose: ChallengePurpose },
	now = new Date()
): Promise<string> {
	const id = randomToken();
	await run(
		db,
		'INSERT INTO challenges (id, user_id, challenge, purpose, expires_at) VALUES (?, ?, ?, ?, ?)',
		id,
		input.userId,
		input.challenge,
		input.purpose,
		challengeExpiresAt(now)
	);
	return id;
}

/** Takes a challenge out, once: it answers only for its purpose and person, and before it expires. */
export async function consumeChallenge(
	db: D1Database,
	input: { id: string; userId: number | null; purpose: ChallengePurpose },
	now = new Date()
): Promise<string | null> {
	const row = await first<{ challenge: string; user_id: number | null; purpose: string }>(
		db,
		'DELETE FROM challenges WHERE id = ? AND expires_at > ? RETURNING challenge, user_id, purpose',
		input.id,
		iso(now)
	);
	if (!row || row.user_id !== input.userId || row.purpose !== input.purpose) return null;
	return row.challenge;
}

/**
 * Removes every passkey of a person who has lost theirs, so they can register
 * a new one after signing in by email. For an editor or the owner to do on
 * someone else's behalf; who may is the editorial domain's to check.
 */
export async function clearPasskeys(db: D1Database, userId: number) {
	const [removed] = await db.batch([
		db.prepare('DELETE FROM passkeys WHERE user_id = ?').bind(userId),
		db.prepare('UPDATE sessions SET passkey_at = NULL WHERE user_id = ?').bind(userId)
	]);
	return removed.meta.changes;
}
