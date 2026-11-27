const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface Rule {
	/** At most this many in one window. */
	max: number;
	/** The window's length; windows start at whole multiples of it since the epoch (UTC). */
	window: number;
}

/**
 * The limits. Sign-in requests are counted per address (after Turnstile, so
 * nobody can use up someone else's) and per IP (before it). IP windows are at
 * most an hour, since the privacy text promises IPs are gone within a day.
 * Many people in Mongolia share an address behind their mobile carrier, so the
 * IP limit is loose; Turnstile is the real guard.
 */
export const RULES = {
	'signin:ip': [{ max: 30, window: HOUR }],
	'signin:email': [
		{ max: 5, window: HOUR },
		{ max: 20, window: DAY }
	],
	suggest: [
		{ max: 30, window: HOUR },
		{ max: 200, window: DAY }
	],
	comment: [
		{ max: 30, window: HOUR },
		{ max: 200, window: DAY }
	],
	vote: [{ max: 300, window: HOUR }]
} as const satisfies Record<string, readonly Rule[]>;

export type LimitName = keyof typeof RULES;
export type UserLimit = 'suggest' | 'comment' | 'vote';

/** The key prefix of every IP-keyed row, which the cleanup clears whatever their windows. */
export const IP_PREFIX = 'signin:ip:';

/** A window's start as the key shows it: `2026-11-28`, `2026-11-28T10` or `2026-11-28T10:15`. */
export function windowLabel(start: number, window: number): string {
	const text = new Date(start).toISOString();
	if (window % DAY === 0) return text.slice(0, 10);
	if (window % HOUR === 0) return text.slice(0, 13);
	return text.slice(0, 16);
}

/**
 * An IP as it is counted: IPv4 as it is, IPv6 by its /64, since one
 * connection is usually handed a whole /64 to pick addresses from.
 */
export function ipSubject(ip: string): string {
	const text = ip.trim().toLowerCase();
	if (!text.includes(':')) return text;
	const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(text);
	if (mapped) return mapped[1];
	const [head, tail = ''] = text.split('::');
	const left = head ? head.split(':') : [];
	const right = text.includes('::') && tail ? tail.split(':') : [];
	const groups = text.includes('::')
		? [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
		: left;
	return (
		groups
			.slice(0, 4)
			.map((g) => g.replace(/^0+(?=.)/, ''))
			.join(':') + '::/64'
	);
}

export type LimitResult = { ok: true } | { ok: false; retryAfter: number };

/**
 * Counts one more of `name` for `subject` in each of its windows, and says
 * whether that stays within every one. One upsert a window, all in one batch,
 * so concurrent requests are each counted.
 */
export async function hit(
	db: D1Database,
	name: LimitName,
	subject: string | number,
	now = new Date()
): Promise<LimitResult> {
	const rules: readonly Rule[] = RULES[name];
	const t = now.getTime();
	const windows = rules.map((r) => {
		const start = Math.floor(t / r.window) * r.window;
		return { ...r, start, end: start + r.window };
	});
	const results = await db.batch<{ count: number }>(
		windows.map((w) =>
			db
				.prepare(
					`INSERT INTO limits (key, count, expires_at) VALUES (?, 1, ?)
					ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count`
				)
				.bind(`${name}:${subject}:${windowLabel(w.start, w.window)}`, new Date(w.end).toISOString())
		)
	);
	let retryAfter = 0;
	windows.forEach((w, i) => {
		const count = results[i].results[0]?.count ?? Infinity;
		if (count > w.max) retryAfter = Math.max(retryAfter, Math.ceil((w.end - t) / 1000));
	});
	return retryAfter > 0 ? { ok: false, retryAfter } : { ok: true };
}

/** Counts a suggestion, comment or vote by a signed-in person. */
export const limitUser = (db: D1Database, action: UserLimit, userId: number, now = new Date()) =>
	hit(db, action, userId, now);

export const limitSignInIp = (db: D1Database, ip: string, now = new Date()) =>
	hit(db, 'signin:ip', ipSubject(ip), now);

export const limitSignInEmail = (db: D1Database, email: string, now = new Date()) =>
	hit(db, 'signin:email', email, now);

/** Deletes IP-keyed rows whose windows have ended. The key range keeps it on the primary key. */
export const dropEndedIpRows = (db: D1Database, now = new Date()) =>
	db
		.prepare('DELETE FROM limits WHERE key >= ? AND key < ? AND expires_at <= ?')
		.bind(IP_PREFIX, IP_PREFIX.slice(0, -1) + ';', now.toISOString())
		.run();
