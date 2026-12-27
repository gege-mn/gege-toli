import type { SessionUser } from '../../session.ts';
import { batch, first, prepare, run } from '../db.ts';
import {
	acting,
	allow,
	EditorialError,
	LIMITS,
	nowOf,
	person,
	required,
	type Options
} from '../editorial/index.ts';
import { can } from '../policy.ts';
import { mayClearPasskeys } from './abilities.ts';

// Helping someone back into their account, and checking a legal name. Neither
// is public or an event: the rows say who did it.

/**
 * Clears a person's passkeys and ends their sessions, for someone who lost
 * every passkey: they sign in again by email and add a new one, which rests on
 * the email alone. Logged in `passkey_resets`.
 */
export async function resetPasskeys(
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { reason: string },
	options: Options = {}
): Promise<{ removed: number }> {
	const reason = required(input.reason, LIMITS.words, 'reason');
	const me = await acting(db, user);
	const p = await person(db, subject);
	if (!p) throw new EditorialError('not-found', [`contributor ${subject}`]);
	allow(mayClearPasskeys(me, p), `clear the passkeys of contributor ${subject}`);
	const at = nowOf(options);
	const [, removed] = await batch(db, [
		prepare(
			db,
			`INSERT INTO passkey_resets (subject, actor, reason, removed, at)
			SELECT ?, ?, ?, COUNT(*), ? FROM passkeys WHERE user_id = ?`,
			[subject, me.id, reason, at, subject]
		),
		prepare(db, 'DELETE FROM passkeys WHERE user_id = ?', [subject]),
		prepare(db, 'DELETE FROM sessions WHERE user_id = ?', [subject]),
		prepare(db, 'DELETE FROM challenges WHERE user_id = ?', [subject])
	]);
	return { removed: removed.meta.changes };
}

/**
 * An editor has checked the person's legal name: promotion to editor needs it. `name` is the one
 * they compared, as it is stored, since the person can change it meanwhile; `null` withdraws the
 * check.
 */
export async function setVerified(
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	name: string | null,
	options: Options = {}
): Promise<void> {
	const me = await acting(db, user);
	allow(can(me, 'decide'), 'check a legal name');
	const p = await person(db, subject);
	if (!p) throw new EditorialError('not-found', [`contributor ${subject}`]);
	if (p.id === me.id || p.role === 'owner') {
		throw new EditorialError('forbidden', ['not on yourself or the owner']);
	}
	const { meta } =
		name === null
			? await run(
					db,
					'UPDATE users SET verified = NULL WHERE id = ? AND verified IS NOT NULL',
					subject
				)
			: await run(
					db,
					'UPDATE users SET verified = ? WHERE id = ? AND verified IS NULL AND name = ?',
					JSON.stringify({ by: me.id, at: nowOf(options) }),
					subject,
					name
				);
	if (meta.changes > 0) return;
	if (name === null) throw new EditorialError('unchanged', ['not checked']);
	const checked = await first(
		db,
		'SELECT 1 FROM users WHERE id = ? AND verified IS NOT NULL',
		subject
	);
	throw checked
		? new EditorialError('unchanged', ['already checked'])
		: new EditorialError('stale', ['another name now']);
}

/** The owner is contributor 1, and the site cannot recover the owner. */
const OWNER_ID = 1;

/**
 * What `pnpm run owner:recover` runs: the owner's passkeys, sessions and
 * challenges go, logged first, so the owner signs in by email and adds a new
 * passkey. Each statement does nothing unless contributor 1 is the owner.
 */
export function ownerRecoverySql(at: string): string[] {
	if (Number.isNaN(Date.parse(at)) || /'/.test(at)) throw new Error('not a time');
	const owner = `EXISTS (SELECT 1 FROM users WHERE id = ${OWNER_ID} AND role = 'owner')`;
	return [
		`INSERT INTO passkey_resets (subject, actor, reason, removed, at)
			SELECT ${OWNER_ID}, ${OWNER_ID}, 'owner:recover',
				(SELECT COUNT(*) FROM passkeys WHERE user_id = ${OWNER_ID}), '${at}'
			WHERE ${owner}`,
		`DELETE FROM passkeys WHERE user_id = ${OWNER_ID} AND ${owner}`,
		`DELETE FROM sessions WHERE user_id = ${OWNER_ID} AND ${owner}`,
		`DELETE FROM challenges WHERE user_id = ${OWNER_ID} AND ${owner}`
	];
}
