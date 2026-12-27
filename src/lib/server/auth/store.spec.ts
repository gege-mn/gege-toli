import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { all, first } from '../db.ts';
import { freshDb } from '../test/db.ts';
import { cleanup } from './cleanup.ts';
import { sha256Hex } from './crypto.ts';
import {
	ipNetwork,
	ipSubject,
	limitSignInEmail,
	limitSignInIp,
	limitUser,
	windowLabel
} from './limits.ts';
import {
	addPasskey,
	blockUser,
	clearPasskeys,
	consumeChallenge,
	consumeLoginToken,
	createChallenge,
	createLoginToken,
	createSession,
	deletePasskey,
	deleteUserSessions,
	findOrCreateUser,
	findSession,
	getPasskey,
	listPasskeys,
	markSessionPasskey,
	passkeyName,
	peekLoginToken,
	renamePasskey,
	renewSession,
	unblockUser,
	usePasskey
} from './store.ts';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(
		['users', 'sessions', 'login_tokens', 'passkeys', 'challenges', 'limits'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
	await db
		.prepare(
			"INSERT INTO users (id, role, created_at) VALUES (1, 'owner', '2026-11-27T00:00:00.000Z'), (2, 'contributor', '2026-11-27T00:00:00.000Z')"
		)
		.run();
});

const T0 = new Date('2026-11-28T10:20:00.000Z');
const later = (ms: number, from = T0) => new Date(from.getTime() + ms);
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('users', () => {
	it('makes a new address the next contributor, once, even when two sign-ins race', async () => {
		const [a, b] = await Promise.all([
			findOrCreateUser(db, 'new@example.com', T0),
			findOrCreateUser(db, 'new@example.com', T0)
		]);
		expect(a.user.id).toBe(3);
		expect(b.user.id).toBe(3);
		expect([a.created, b.created].sort()).toEqual([false, true]);
		expect(a.user).toMatchObject({ role: 'contributor', display: 'named', name: null });
		const again = await findOrCreateUser(db, 'new@example.com', T0);
		expect(again).toMatchObject({ created: false, user: { id: 3 } });
	});

	it('blocks a person, ending their sessions, and never the owner', async () => {
		await db.prepare("UPDATE users SET email = 'b@example.com' WHERE id = 2").run();
		const { token } = await createSession(db, 2, T0);
		await createChallenge(db, { userId: 2, challenge: 'c', purpose: 'authenticate' }, T0);
		expect(await blockUser(db, 2, 'spam', T0)).toBe(true);
		expect(await findSession(db, token, T0)).toBeNull();
		expect(await all(db, 'SELECT * FROM challenges')).toEqual([]);
		expect(await first(db, 'SELECT blocked_at, blocked_reason FROM users WHERE id = 2')).toEqual({
			blocked_at: T0.toISOString(),
			blocked_reason: 'spam'
		});
		expect(await blockUser(db, 2, 'again', T0)).toBe(false);
		expect(await blockUser(db, 1, 'no', T0)).toBe(false);
		expect(await unblockUser(db, 2)).toBe(true);
		expect(await unblockUser(db, 2)).toBe(false);
	});
});

describe('sign-in links', () => {
	it('keeps only the hash of the token, good for 15 minutes', async () => {
		const { token, hash } = await createLoginToken(db, 'a@example.com', T0);
		expect(hash).toBe(await sha256Hex(token));
		const rows = await all(db, 'SELECT * FROM login_tokens');
		expect(rows).toEqual([
			{
				id: hash,
				email: 'a@example.com',
				created_at: T0.toISOString(),
				expires_at: later(15 * MIN).toISOString(),
				used_at: null
			}
		]);
		expect(JSON.stringify(rows)).not.toContain(token);
	});

	it('works once: of many clicks at the same moment, exactly one signs in', async () => {
		const { token } = await createLoginToken(db, 'a@example.com', T0);
		expect(await peekLoginToken(db, token, T0)).toBe(true);
		const results = await Promise.all(
			Array.from({ length: 8 }, () => consumeLoginToken(db, token, later(MIN)))
		);
		expect(results.filter((r) => r === 'a@example.com')).toHaveLength(1);
		expect(results.filter((r) => r === null)).toHaveLength(7);
		expect(await consumeLoginToken(db, token, later(MIN))).toBeNull();
		expect(await peekLoginToken(db, token, T0)).toBe(false);
	});

	it('stops working at 15 minutes', async () => {
		const { token } = await createLoginToken(db, 'a@example.com', T0);
		expect(await consumeLoginToken(db, token, later(15 * MIN))).toBeNull();
		const { token: other } = await createLoginToken(db, 'a@example.com', T0);
		expect(await consumeLoginToken(db, other, later(15 * MIN - 1))).toBe('a@example.com');
		expect(await consumeLoginToken(db, 'x'.repeat(43), T0)).toBeNull();
	});
});

describe('sessions', () => {
	it('opens a session kept by the hash of its token, for 30 days', async () => {
		const { token, id } = await createSession(db, 2, T0);
		expect(id).toBe(await sha256Hex(token));
		const session = await findSession(db, token, T0);
		expect(session).toMatchObject({
			id,
			user_id: 2,
			expires_at: later(30 * DAY).toISOString(),
			seen_at: T0.toISOString(),
			passkey_at: null,
			user: { id: 2, role: 'contributor' }
		});
	});

	it('renews only when a day has passed since the last renewal', async () => {
		const { token } = await createSession(db, 2, T0);
		const s = (await findSession(db, token, T0))!;
		expect(await renewSession(db, s, later(DAY - 1))).toBe(false);
		expect((await findSession(db, token, T0))!.expires_at).toBe(later(30 * DAY).toISOString());
		expect(await renewSession(db, s, later(DAY))).toBe(true);
		const renewed = (await findSession(db, token, later(DAY)))!;
		expect(renewed.seen_at).toBe(later(DAY).toISOString());
		expect(renewed.expires_at).toBe(later(31 * DAY).toISOString());
		expect(await renewSession(db, renewed, later(DAY + HOUR))).toBe(false);
	});

	it('ends at its expiry, and the row goes with it', async () => {
		const { token } = await createSession(db, 2, T0);
		expect(await findSession(db, token, later(30 * DAY - 1))).not.toBeNull();
		expect(await findSession(db, token, later(30 * DAY))).toBeNull();
		expect(await all(db, 'SELECT * FROM sessions')).toEqual([]);
	});

	it('marks a passkey check and ends all of a person’s sessions at once', async () => {
		const a = await createSession(db, 2, T0);
		const b = await createSession(db, 2, T0);
		const c = await createSession(db, 1, T0);
		await markSessionPasskey(db, a.id, later(MIN));
		expect((await findSession(db, a.token, T0))!.passkey_at).toBe(later(MIN).toISOString());
		await deleteUserSessions(db, 2);
		expect(await findSession(db, a.token, T0)).toBeNull();
		expect(await findSession(db, b.token, T0)).toBeNull();
		expect(await findSession(db, c.token, T0)).not.toBeNull();
	});
});

describe('passkeys', () => {
	const key = { id: 'cred-1', publicKey: 'pk', counter: 0, transports: ['internal' as const] };

	it('adds, lists, renames and deletes, only among the person’s own', async () => {
		expect(await addPasskey(db, 2, key, 'Phone', T0)).toBe(true);
		expect(await addPasskey(db, 1, key, 'Theirs', T0)).toBe(false);
		expect(await listPasskeys(db, 2)).toEqual([
			{
				id: 'cred-1',
				name: 'Phone',
				transports: ['internal'],
				createdAt: T0.toISOString(),
				usedAt: null
			}
		]);
		expect(await getPasskey(db, 1, 'cred-1')).toBeNull();
		expect(await renamePasskey(db, 1, 'cred-1', 'x')).toBe(false);
		expect(await renamePasskey(db, 2, 'cred-1', '  Laptop\n ')).toBe(true);
		expect((await listPasskeys(db, 2))[0].name).toBe('Laptop');
		expect(await deletePasskey(db, 1, 'cred-1')).toBe(false);
		expect(await deletePasskey(db, 2, 'cred-1')).toBe(true);
		expect(await listPasskeys(db, 2)).toEqual([]);
	});

	it('cuts names to one line of 60 characters', () => {
		expect(passkeyName('')).toBeNull();
		expect(passkeyName('   ')).toBeNull();
		expect(passkeyName(5)).toBeNull();
		expect(passkeyName('a\nb')).toBe('a b');
		expect(passkeyName('я'.repeat(80))).toBe('я'.repeat(60));
	});

	it('moves the counter only forward, allowing authenticators that keep none', async () => {
		await addPasskey(db, 2, key, null, T0);
		expect(await usePasskey(db, 2, 'cred-1', 0, T0)).toBe(true);
		expect(await usePasskey(db, 2, 'cred-1', 3, later(MIN))).toBe(true);
		expect(await usePasskey(db, 2, 'cred-1', 3, later(MIN))).toBe(false);
		expect(await usePasskey(db, 2, 'cred-1', 2, later(MIN))).toBe(false);
		expect(await usePasskey(db, 2, 'cred-1', 0, later(MIN))).toBe(false);
		expect(await usePasskey(db, 1, 'cred-1', 9, later(MIN))).toBe(false);
		expect(await getPasskey(db, 2, 'cred-1')).toMatchObject({ counter: 3 });
		expect((await listPasskeys(db, 2))[0].usedAt).toBe(later(MIN).toISOString());
	});

	it('clears a person’s passkeys and the checks their sessions hold', async () => {
		await addPasskey(db, 2, key, null, T0);
		const s = await createSession(db, 2, T0);
		await markSessionPasskey(db, s.id, T0);
		expect(await clearPasskeys(db, 2)).toBe(1);
		expect(await listPasskeys(db, 2)).toEqual([]);
		expect((await findSession(db, s.token, T0))!.passkey_at).toBeNull();
	});
});

describe('challenges', () => {
	it('answers once, for its purpose and person, within five minutes', async () => {
		const make = () => createChallenge(db, { userId: 2, challenge: 'ch', purpose: 'register' }, T0);
		const id = await make();
		const take = (over: object = {}, at = later(MIN)) =>
			consumeChallenge(db, { id, userId: 2, purpose: 'register', ...over }, at);
		const [one, two] = await Promise.all([take(), take()]);
		expect([one, two].sort()).toEqual(['ch', null]);

		const id2 = await make();
		expect(await consumeChallenge(db, { id: id2, userId: 1, purpose: 'register' }, T0)).toBeNull();
		expect(await consumeChallenge(db, { id: id2, userId: 2, purpose: 'register' }, T0)).toBeNull();

		const id3 = await make();
		expect(
			await consumeChallenge(db, { id: id3, userId: 2, purpose: 'authenticate' }, T0)
		).toBeNull();

		const id4 = await make();
		expect(
			await consumeChallenge(db, { id: id4, userId: 2, purpose: 'register' }, later(5 * MIN))
		).toBeNull();
	});
});

describe('rate limits', () => {
	it('labels windows as the key shows them', () => {
		expect(windowLabel(Date.parse('2026-11-28T10:00:00Z'), HOUR)).toBe('2026-11-28T10');
		expect(windowLabel(Date.parse('2026-11-28T00:00:00Z'), DAY)).toBe('2026-11-28');
		expect(windowLabel(Date.parse('2026-11-28T10:15:00Z'), 15 * MIN)).toBe('2026-11-28T10:15');
	});

	it('counts IPv6 by its /64 and IPv4-mapped as IPv4', () => {
		expect(ipSubject('1.2.3.4')).toBe('1.2.3.4');
		expect(ipSubject('2001:db8:0:1:aaaa::1')).toBe('2001:db8:0:1::/64');
		expect(ipSubject('2001:DB8:0:1:bbbb:1:2:3')).toBe('2001:db8:0:1::/64');
		expect(ipSubject('2001:db8::1')).toBe('2001:db8:0:0::/64');
		expect(ipSubject('::1')).toBe('0:0:0:0::/64');
		expect(ipSubject('::ffff:10.0.0.1')).toBe('10.0.0.1');
	});

	it('counts a network as IPv4 by its /24 and IPv6 by its /48', () => {
		expect(ipNetwork('1.2.3.4')).toBe('1.2.3.0/24');
		expect(ipNetwork('::ffff:10.0.0.1')).toBe('10.0.0.0/24');
		expect(ipNetwork('2001:db8:5:1:aaaa::1')).toBe('2001:db8:5::/48');
		expect(ipNetwork('2001:db8::1')).toBe('2001:db8:0::/48');
	});

	it('allows five sign-ins an hour per address from one network, then waits for the next window', async () => {
		for (let i = 0; i < 5; i++) {
			const ok = await limitSignInEmail(db, 'a@example.com', `10.0.0.${i}`, later(i * MIN));
			expect(ok).toEqual({ ok: true });
		}
		expect(await limitSignInEmail(db, 'a@example.com', '10.0.0.99', later(6 * MIN))).toEqual({
			ok: false,
			retryAfter: 34 * 60
		});
		expect((await limitSignInEmail(db, 'b@example.com', '10.0.0.1', later(6 * MIN))).ok).toBe(true);
		const nextHour = new Date('2026-11-28T11:00:00Z');
		expect((await limitSignInEmail(db, 'a@example.com', '10.0.0.1', nextHour)).ok).toBe(true);
	});

	it('leaves an address its sign-ins from other networks when one network has used up its own', async () => {
		for (let i = 0; i < 12; i++) await limitSignInEmail(db, 'a@example.com', '203.0.113.9', T0);
		expect((await limitSignInEmail(db, 'a@example.com', '203.0.113.9', T0)).ok).toBe(false);
		// The owner, elsewhere, still gets in: the refused requests were not counted over all.
		expect(await limitSignInEmail(db, 'a@example.com', '198.51.100.4', T0)).toEqual({ ok: true });
		expect(
			await first(
				db,
				"SELECT count FROM limits WHERE key = 'signin:email:a@example.com:2026-11-28T10'"
			)
		).toEqual({ count: 6 });
		// The network's row holds neither the IP nor the address, and goes with the IP rows.
		const keys = (
			await all<{ key: string }>(db, "SELECT key FROM limits WHERE key LIKE 'signin:ip:net:%'")
		).map((r) => r.key);
		expect(keys).toHaveLength(2);
		expect(keys.join(' ')).not.toMatch(/203\.0|198\.51|example/);
	});

	it('holds an address to twenty an hour over all networks, and fifty a day', async () => {
		for (let n = 0; n < 4; n++) {
			for (let i = 0; i < 5; i++) {
				expect((await limitSignInEmail(db, 'a@example.com', `10.0.${n}.${i}`, T0)).ok).toBe(true);
			}
		}
		expect((await limitSignInEmail(db, 'a@example.com', '10.0.9.1', T0)).ok).toBe(false);
		// The refused one counts toward the day: 21 so far, 29 to go.
		for (let h = 1; h < 4; h++) {
			for (let i = 0; i < (h === 3 ? 9 : 10); i++) {
				const at = new Date(Date.UTC(2026, 10, 28, 10 + h, i));
				expect((await limitSignInEmail(db, 'a@example.com', null, at)).ok).toBe(true);
			}
		}
		const result = await limitSignInEmail(
			db,
			'a@example.com',
			null,
			new Date('2026-11-28T15:00:00Z')
		);
		expect(result).toEqual({ ok: false, retryAfter: 9 * 3600 });
	});

	it('counts concurrent requests, each of them', async () => {
		const results = await Promise.all(
			Array.from({ length: 40 }, () => limitSignInIp(db, '9.9.9.9', T0))
		);
		expect(results.filter((r) => r.ok)).toHaveLength(30);
		expect(
			await first(db, "SELECT count FROM limits WHERE key = 'signin:ip:9.9.9.9:2026-11-28T10'")
		).toEqual({ count: 40 });
	});

	it('limits a person’s suggestions, comments and votes separately', async () => {
		for (let i = 0; i < 30; i++) expect((await limitUser(db, 'comment', 2, T0)).ok).toBe(true);
		expect((await limitUser(db, 'comment', 2, T0)).ok).toBe(false);
		expect((await limitUser(db, 'suggest', 2, T0)).ok).toBe(true);
		expect((await limitUser(db, 'vote', 2, T0)).ok).toBe(true);
		expect((await limitUser(db, 'comment', 1, T0)).ok).toBe(true);
	});
});

describe('cleanup', () => {
	it('deletes what has expired, and every IP row whatever its window', async () => {
		const { token: oldLink } = await createLoginToken(db, 'old@example.com', T0);
		const { token: newLink } = await createLoginToken(db, 'new@example.com', later(DAY));
		await createSession(db, 2, T0);
		const kept = await createSession(db, 2, later(2 * DAY));
		await createChallenge(db, { userId: 2, challenge: 'a', purpose: 'register' }, T0);
		await limitSignInEmail(db, 'a@example.com', null, T0);
		await limitSignInIp(db, '1.2.3.4', later(31 * DAY));
		await limitSignInEmail(db, 'b@example.com', '1.2.3.4', later(31 * DAY));

		const now = later(31 * DAY);
		expect(await cleanup({ DB: db, FILES: files }, now)).toEqual({
			loginTokens: 2,
			sessions: 1,
			challenges: 1,
			limits: 4,
			proofs: 0
		});
		expect(await peekLoginToken(db, oldLink, T0)).toBe(false);
		expect(await peekLoginToken(db, newLink, later(DAY))).toBe(false);
		expect(await findSession(db, kept.token, now)).not.toBeNull();
		const keys = (await all<{ key: string }>(db, 'SELECT key FROM limits')).map((r) => r.key);
		expect(keys.some((k) => k.startsWith('signin:ip:'))).toBe(false);
		expect(keys.filter((k) => k.startsWith('signin:email:b@example.com'))).toHaveLength(2);
	});
});
