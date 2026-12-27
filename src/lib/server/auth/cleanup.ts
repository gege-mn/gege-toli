import { IP_PREFIX } from './limits.ts';
import { cleanNameRequests } from './name-requests.ts';

export interface Cleaned {
	loginTokens: number;
	sessions: number;
	challenges: number;
	limits: number;
	/** Files sent as proof of a name that no request waits with any more. */
	proofs: number;
}

/**
 * The nightly cleanup: expired sign-in links (and the addresses in them),
 * sessions, passkey challenges and rate-limit windows. Every IP-keyed row
 * goes, ended or not, so no IP is kept longer than a day even if nobody signs
 * in to clear it sooner; the cost is that those windows start over at night.
 * The names that wait with their proof have rules of their own (`cleanNameRequests`).
 */
export async function cleanup(
	env: { DB: D1Database; FILES: R2Bucket },
	now = new Date()
): Promise<Cleaned> {
	const db = env.DB;
	const at = now.toISOString();
	const [loginTokens, sessions, challenges, limits] = await db.batch([
		db.prepare('DELETE FROM login_tokens WHERE expires_at <= ?').bind(at),
		db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(at),
		db.prepare('DELETE FROM challenges WHERE expires_at <= ?').bind(at),
		db
			.prepare('DELETE FROM limits WHERE expires_at <= ? OR (key >= ? AND key < ?)')
			.bind(at, IP_PREFIX, IP_PREFIX.slice(0, -1) + ';')
	]);
	const proofs = await cleanNameRequests(db, env.FILES, now);
	return {
		loginTokens: loginTokens.meta.changes,
		sessions: sessions.meta.changes,
		challenges: challenges.meta.changes,
		limits: limits.meta.changes,
		proofs
	};
}
