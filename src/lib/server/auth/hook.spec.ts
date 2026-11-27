import { toScript } from '@gege-mn/mongol-bichig';
import type { RequestEvent } from '@sveltejs/kit';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { first } from '../db.ts';
import { FakeCookies, fakeEvent } from '../test/cookies.ts';
import { freshDb } from '../test/db.ts';
import { SESSION_COOKIE } from './cookies.ts';
import { loadUser, loadUserAt } from './hook.ts';
import { blockUser, createSession, markSessionPasskey } from './store.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(['users', 'sessions'].map((t) => db.prepare(`DELETE FROM ${t}`)));
	await db
		.prepare(
			`INSERT INTO users (id, email, role, name, display, terms_at, created_at) VALUES
			(1, 'o@example.com', 'owner', NULL, 'named', NULL, 'then'),
			(2, 'e@example.com', 'editor', ?, 'numbered', '2026-11-20T00:00:00.000Z', 'then')`
		)
		.bind(JSON.stringify({ bichig: { given: toScript('bayar'), father: toScript('dorji') } }))
		.run();
});

const T0 = new Date('2026-11-28T10:00:00.000Z');
const HOUR = 3600_000;
const at = (ms: number) => new Date(T0.getTime() + ms);

async function withSession(userId: number) {
	const { token, id } = await createSession(db, userId, T0);
	const cookies = new FakeCookies({ [SESSION_COOKIE]: token });
	return { token, id, cookies, event: fakeEvent(db, cookies) };
}

describe('loadUser', () => {
	it('is nobody without a cookie, and reads nothing', async () => {
		const cookies = new FakeCookies();
		expect(await loadUser(fakeEvent(db, cookies))).toBeNull();
		expect(cookies.sets).toEqual([]);
		expect(cookies.deletes).toEqual([]);
	});

	it('is nobody without the platform, as when prerendering', async () => {
		const { cookies } = await withSession(2);
		expect(await loadUser({ cookies, platform: undefined } as unknown as RequestEvent)).toBeNull();
	});

	it('clears a cookie that is not a token, or whose session is gone', async () => {
		const bad = new FakeCookies({ [SESSION_COOKIE]: 'garbage' });
		expect(await loadUser(fakeEvent(db, bad))).toBeNull();
		expect(bad.deletes).toEqual([SESSION_COOKIE]);
		const gone = new FakeCookies({ [SESSION_COOKIE]: 'A'.repeat(43) });
		expect(await loadUser(fakeEvent(db, gone))).toBeNull();
		expect(gone.deletes).toEqual([SESSION_COOKIE]);
	});

	it('gives the person as pages see them, never their address', async () => {
		const { event } = await withSession(2);
		const user = await loadUserAt(event, at(HOUR));
		expect(user).toEqual({
			id: 2,
			role: 'editor',
			name: { bichig: { given: toScript('bayar'), father: toScript('dorji') } },
			display: 'numbered',
			ready: true,
			passkeyFresh: false
		});
		expect(JSON.stringify(user)).not.toContain('@');
		const owner = await withSession(1);
		expect(await loadUserAt(owner.event, at(HOUR))).toMatchObject({ role: 'owner', ready: false });
	});

	it('is fresh for editor actions for 12 hours after a passkey check', async () => {
		const { id, event } = await withSession(2);
		await markSessionPasskey(db, id, at(HOUR));
		expect((await loadUserAt(event, at(13 * HOUR - 1)))!.passkeyFresh).toBe(true);
		expect((await loadUserAt(event, at(13 * HOUR)))!.passkeyFresh).toBe(false);
	});

	it('renews the session and its cookie once a day, not on every request', async () => {
		const { id, token, cookies, event } = await withSession(2);
		await loadUserAt(event, at(HOUR));
		await loadUserAt(event, at(23 * HOUR));
		expect(cookies.sets).toEqual([]);
		await loadUserAt(event, at(25 * HOUR));
		expect(cookies.sets).toMatchObject([
			{ name: SESSION_COOKIE, value: token, options: { maxAge: 30 * 86400 } }
		]);
		expect(await first(db, 'SELECT seen_at, expires_at FROM sessions WHERE id = ?', id)).toEqual({
			seen_at: at(25 * HOUR).toISOString(),
			expires_at: at(25 * HOUR + 30 * 24 * HOUR).toISOString()
		});
		await loadUserAt(event, at(26 * HOUR));
		expect(cookies.sets).toHaveLength(1);
		// Renewed, it outlives the 30 days it was opened with.
		expect(await loadUserAt(event, at(30 * 24 * HOUR + HOUR))).not.toBeNull();
	});

	it('ends an expired session', async () => {
		const { cookies, event } = await withSession(2);
		expect(await loadUserAt(event, at(30 * 24 * HOUR))).toBeNull();
		expect(cookies.deletes).toEqual([SESSION_COOKIE]);
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
	});

	it('lets no blocked person in, even through a session that outlived the block', async () => {
		const { event } = await withSession(2);
		await blockUser(db, 2, 'spam', T0);
		expect(await loadUserAt(event, at(HOUR))).toBeNull();

		await db.prepare('UPDATE users SET blocked_at = NULL WHERE id = 2').run();
		const again = await withSession(2);
		await db.prepare("UPDATE users SET blocked_at = 'now' WHERE id = 2").run();
		expect(await loadUserAt(again.event, at(HOUR))).toBeNull();
		expect(again.cookies.deletes).toEqual([SESSION_COOKIE]);
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
	});
});
