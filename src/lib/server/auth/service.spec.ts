import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '../../session.ts';
import { all, first } from '../db.ts';
import { Authenticator } from '../test/authenticator.ts';
import { FakeCookies, fakeEvent } from '../test/cookies.ts';
import { freshDb } from '../test/db.ts';
import { CHALLENGE_COOKIE, SESSION_COOKIE } from './cookies.ts';
import { ownerEmailSql } from './email.ts';
import { loadUserAt } from './hook.ts';
import { sendSignInLink } from './mail.ts';
import { askForName } from './name-requests.ts';
import {
	acceptTerms,
	beginPasskeyCheck,
	beginPasskeyRegistration,
	checkSignInToken,
	deleteAccount,
	finishPasskeyCheck,
	finishPasskeyRegistration,
	listPasskeys,
	passkeyRecent,
	removePasskey,
	requestSignIn,
	setDisplay,
	setName,
	signInLink,
	signOut,
	signOutEverywhere,
	verifySignIn,
	type AuthEnv
} from './service.ts';
import { blockUser } from './store.ts';

const ORIGIN = 'http://localhost:5173';
let env: AuthEnv & { FILES: R2Bucket };

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	const fresh = await freshDb();
	({ db, dispose } = fresh);
	env = { ORIGIN, FILES: fresh.files };
});
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(
		['users', 'sessions', 'login_tokens', 'passkeys', 'challenges', 'limits', 'name_requests'].map(
			(t) => db.prepare(`DELETE FROM ${t}`)
		)
	);
	await db
		.prepare(
			"INSERT INTO users (id, role, name, created_at) VALUES (1, 'owner', ?, '2026-11-27T00:00:00.000Z')"
		)
		.bind(JSON.stringify({ bichig: { given: toScript('bayar'), father: toScript('dorji') } }))
		.run();
});

const passing = vi.fn<typeof fetch>(() =>
	Promise.resolve(Response.json({ success: true, hostname: 'example.com' }))
);
const failing = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ success: false })));

/** A mailbox: what `send` was asked to send, by address. */
function mailbox() {
	const sent: { email: string; link: string; locale: string }[] = [];
	const send: typeof sendSignInLink = (_env, input) => {
		sent.push({ email: input.email, link: input.link, locale: input.locale });
		return Promise.resolve({ via: 'console' });
	};
	return { sent, send };
}

const tokenOf = (link: string) => new URL(link).searchParams.get('token')!;

/** Signs an address in the way a person does: asks for a link, opens it. */
async function signIn(email: string, cookies = new FakeCookies()) {
	const box = mailbox();
	const asked = await requestSignIn(
		db,
		env,
		{ email, ip: '10.0.0.1', turnstileToken: 'ok', locale: 'en' },
		{ fetch: passing, send: box.send }
	);
	expect(asked.ok).toBe(true);
	const result = await verifySignIn(db, env, cookies, tokenOf(box.sent[0].link));
	return { result, cookies, user: await loadUserAt(fakeEvent(db, cookies), new Date()) };
}

describe('requestSignIn', () => {
	it('mails a link to the verify page in the visitor’s language', async () => {
		const box = mailbox();
		const result = await requestSignIn(
			db,
			env,
			{ email: ' New@Example.COM ', ip: '10.0.0.1', turnstileToken: 'ok', locale: 'mn-MN' },
			{ fetch: passing, send: box.send }
		);
		expect(result).toEqual({ ok: true, email: 'new@example.com' });
		expect(box.sent).toHaveLength(1);
		expect(box.sent[0].link).toMatch(
			/^http:\/\/localhost:5173\/mn\/auth\/verify\?token=[\w-]{43}$/
		);
		expect(signInLink(ORIGIN, 'mn-Mong', 'T')).toBe(`${ORIGIN}/auth/verify?token=T`);
		expect(signInLink(ORIGIN, 'en', 'T')).toBe(`${ORIGIN}/en/auth/verify?token=T`);
		expect(signInLink(ORIGIN, 'en', 'T', '/en/w/5')).toBe(
			`${ORIGIN}/en/auth/verify?token=T&redirectTo=%2Fen%2Fw%2F5`
		);
		expect(signInLink(ORIGIN, 'en', 'T', '//evil.example')).toBe(
			`${ORIGIN}/en/auth/verify?token=T`
		);
		expect(await checkSignInToken(db, tokenOf(box.sent[0].link))).toBe(true);
		expect(await checkSignInToken(db, 'nope')).toBe(false);
	});

	it('answers the same for an address with an account and one without, and makes no account', async () => {
		await db.prepare("UPDATE users SET email = 'known@example.com' WHERE id = 1").run();
		const box = mailbox();
		const ask = (email: string) =>
			requestSignIn(
				db,
				env,
				{ email, ip: '10.0.0.1', turnstileToken: 'ok', locale: 'en' },
				{ fetch: passing, send: box.send }
			);
		const known = await ask('known@example.com');
		const unknown = await ask('unknown@example.com');
		expect(Object.keys(known)).toEqual(Object.keys(unknown));
		expect(known.ok && unknown.ok).toBe(true);
		expect(box.sent.map((m) => m.email)).toEqual(['known@example.com', 'unknown@example.com']);
		expect(await first(db, "SELECT id FROM users WHERE email = 'unknown@example.com'")).toBeNull();
	});

	it('refuses a bad address, an unsolved Turnstile, and sends nothing for either', async () => {
		const box = mailbox();
		const ask = (email: string, fetchFn: typeof fetch) =>
			requestSignIn(
				db,
				env,
				{ email, ip: '10.0.0.1', turnstileToken: 'tok', locale: 'en' },
				{ fetch: fetchFn, send: box.send }
			);
		for (const bad of ['', 'no-at', 'a@b', 'a b@c.d', `${'a'.repeat(250)}@b.cd`, 'a@b..c']) {
			expect(await ask(bad, passing)).toEqual({ ok: false, code: 'email' });
		}
		expect(await ask('a@example.com', failing)).toEqual({ ok: false, code: 'turnstile' });
		expect(box.sent).toEqual([]);
		expect(await all(db, 'SELECT * FROM login_tokens')).toEqual([]);
		// An unsolved Turnstile spends none of the address's allowance.
		expect(await all(db, "SELECT * FROM limits WHERE key LIKE 'signin:email:%'")).toEqual([]);
	});

	it('limits each address and each IP', async () => {
		const box = mailbox();
		const at = new Date('2026-11-28T10:00:00Z');
		const ask = (email: string, ip: string) =>
			requestSignIn(
				db,
				env,
				{ email, ip, turnstileToken: 'ok', locale: 'en' },
				{ fetch: passing, send: box.send, now: at }
			);
		for (let i = 0; i < 5; i++) expect((await ask('a@example.com', `10.0.0.${i}`)).ok).toBe(true);
		expect(await ask('a@example.com', '10.0.0.99')).toEqual({
			ok: false,
			code: 'limited',
			retryAfter: 3600
		});
		// From another network the address still gets its link.
		expect((await ask('a@example.com', '10.0.1.1')).ok).toBe(true);
		for (let i = 0; i < 30; i++) expect((await ask(`p${i}@example.com`, '10.9.9.9')).ok).toBe(true);
		expect(await ask('q@example.com', '10.9.9.9')).toMatchObject({ ok: false, code: 'limited' });
		expect(await ask('q@example.com', '10.9.9.8')).toMatchObject({ ok: true });
	});

	it('drops IP rows whose hour has ended on the next request', async () => {
		const box = mailbox();
		const ask = (now: Date) =>
			requestSignIn(
				db,
				env,
				{ email: 'a@example.com', ip: '10.0.0.1', turnstileToken: 'ok', locale: 'en' },
				{ fetch: passing, send: box.send, now }
			);
		await ask(new Date('2026-11-28T10:30:00Z'));
		await ask(new Date('2026-11-28T12:30:00Z'));
		const keys = await all<{ key: string }>(
			db,
			"SELECT key FROM limits WHERE key LIKE 'signin:ip:%'"
		);
		expect(keys.map((k) => k.key).filter((k) => !k.startsWith('signin:ip:net:'))).toEqual([
			'signin:ip:10.0.0.1:2026-11-28T12'
		]);
		expect(keys.filter((k) => k.key.startsWith('signin:ip:net:'))).toHaveLength(1);
	});

	it('sends a blocked person nothing, with the same answer', async () => {
		await db.prepare("UPDATE users SET email = 'b@example.com' WHERE id = 1").run();
		await db.prepare("UPDATE users SET role = 'contributor' WHERE id = 1").run();
		await blockUser(db, 1, 'spam');
		const box = mailbox();
		const result = await requestSignIn(
			db,
			env,
			{ email: 'b@example.com', ip: null, turnstileToken: 'ok', locale: 'en' },
			{ fetch: passing, send: box.send }
		);
		expect(result).toEqual({ ok: true, email: 'b@example.com' });
		expect(box.sent).toEqual([]);
	});

	it('says the mail is unavailable when it cannot be sent', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const result = await requestSignIn(
			db,
			{ ORIGIN: 'https://toli.gege.mn', TURNSTILE_SECRET: 'secret' },
			{ email: 'a@example.com', ip: null, turnstileToken: 'ok', locale: 'en' },
			{
				fetch: () => Promise.resolve(Response.json({ success: true, hostname: 'toli.gege.mn' }))
			}
		);
		expect(result).toEqual({ ok: false, code: 'unavailable' });
		vi.restoreAllMocks();
	});

	it('logs only the status and code of a failed send, never Ray’s words, which may hold the address', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const result = await requestSignIn(
			db,
			{
				ORIGIN: 'https://toli.gege.mn',
				TURNSTILE_SECRET: 'secret',
				RAY_API_KEY: 'ck_test',
				RAY_EMAIL_CHANNEL_ID: 'channel-1'
			},
			{ email: 'secret.person@example.com', ip: null, turnstileToken: 'ok', locale: 'en' },
			{
				fetch: () => Promise.resolve(Response.json({ success: true, hostname: 'toli.gege.mn' })),
				send: (env, input) =>
					sendSignInLink(env, input, () =>
						Promise.resolve(
							Response.json(
								{ error: 'validation_error', message: `${input.email} is not deliverable` },
								{ status: 400, headers: { 'x-request-id': 'req-1' } }
							)
						)
					)
			}
		);
		expect(result).toEqual({ ok: false, code: 'unavailable' });
		const logged = log.mock.calls.flat().map(String).join(' ');
		expect(logged).toContain('ray 400 validation_error');
		expect(logged).not.toContain('secret.person');
		log.mockRestore();
	});
});

describe('verifySignIn', () => {
	it('opens a session for a new person, making them the next contributor', async () => {
		const { result, cookies, user } = await signIn('new@example.com');
		expect(result).toEqual({ ok: true, userId: 2, created: true, ready: false });
		expect(cookies.sets[0]).toMatchObject({
			name: SESSION_COOKIE,
			options: { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 30 * 86400 }
		});
		expect(user).toEqual({
			id: 2,
			role: 'contributor',
			name: null,
			display: 'named',
			ready: false,
			passkeyFresh: false
		});
	});

	it('refuses a link used, malformed, or for a blocked person', async () => {
		const box = mailbox();
		await requestSignIn(
			db,
			env,
			{ email: 'a@example.com', ip: null, turnstileToken: 'ok', locale: 'en' },
			{ fetch: passing, send: box.send }
		);
		const token = tokenOf(box.sent[0].link);
		const [first, second] = await Promise.all([
			verifySignIn(db, env, new FakeCookies(), token),
			verifySignIn(db, env, new FakeCookies(), token)
		]);
		expect([first.ok, second.ok].sort()).toEqual([false, true]);
		expect(await verifySignIn(db, env, new FakeCookies(), 'short')).toEqual({
			ok: false,
			code: 'invalid'
		});
		expect(await verifySignIn(db, env, new FakeCookies(), undefined)).toMatchObject({
			ok: false
		});

		await requestSignIn(
			db,
			env,
			{ email: 'a@example.com', ip: null, turnstileToken: 'ok', locale: 'en' },
			{ fetch: passing, send: box.send }
		);
		await blockUser(db, 2, 'spam');
		const cookies = new FakeCookies();
		expect(await verifySignIn(db, env, cookies, tokenOf(box.sent[1].link))).toEqual({
			ok: false,
			code: 'blocked'
		});
		expect(cookies.sets).toEqual([]);
	});

	it('replaces a session already in the browser', async () => {
		const { cookies } = await signIn('a@example.com');
		const before = cookies.get(SESSION_COOKIE);
		await signIn('b@example.com', cookies);
		expect(cookies.get(SESSION_COOKIE)).not.toBe(before);
		expect(await all(db, 'SELECT user_id FROM sessions')).toEqual([{ user_id: 3 }]);
	});
});

describe('contributor 1, the owner', () => {
	it('signs in with the address db:owner gives it', async () => {
		await db
			.prepare(
				"INSERT INTO users (id, email, created_at) VALUES (2, 'owner@example.com', '2026-11-27T00:00:00.000Z')"
			)
			.run();
		for (const sql of ownerEmailSql(' Owner@Example.com ')) await db.prepare(sql).run();
		expect(await all(db, 'SELECT id, email FROM users ORDER BY id')).toEqual([
			{ id: 1, email: 'owner@example.com' },
			{ id: 2, email: null }
		]);
		expect(() => ownerEmailSql("o'wner@example.com")).toThrow();
		expect(() => ownerEmailSql('nobody')).toThrow();

		const { result, user, cookies } = await signIn('OWNER@example.com');
		expect(result).toEqual({ ok: true, userId: 1, created: false, ready: false });
		expect(user).toMatchObject({ id: 1, role: 'owner', ready: false, passkeyFresh: false });
		expect(user?.name?.bichig.given).toBe(toScript('bayar'));

		await acceptTerms(db, 1);
		expect(await loadUserAt(fakeEvent(db, cookies), new Date())).toMatchObject({ ready: true });
	});
});

describe('settings', () => {
	it('sets a name, the display and the terms, which make a person ready', async () => {
		const { cookies } = await signIn('a@example.com');
		const bad = await setName(db, 2, { 'bichig.given': 'Bayar' });
		expect(bad.ok).toBe(false);
		const good = await setName(db, 2, {
			'bichig.given': toScript('bayar'),
			'bichig.father': toScript('dorji'),
			'cyrillic.given': 'баяр',
			'cyrillic.father': 'дорж'
		});
		expect(good.ok).toBe(true);
		expect(await setDisplay(db, 2, 'numbered')).toBe(true);
		expect(await setDisplay(db, 2, 'hidden')).toBe(false);
		const event = fakeEvent(db, cookies);
		expect(await loadUserAt(event, new Date())).toMatchObject({
			ready: false,
			display: 'numbered',
			name: { cyrillic: { given: 'Баяр', father: 'Дорж' } }
		});
		await acceptTerms(db, 2, new Date('2026-11-28T00:00:00Z'));
		await acceptTerms(db, 2, new Date('2026-11-29T00:00:00Z'));
		expect(await first(db, 'SELECT terms_at FROM users WHERE id = 2')).toEqual({
			terms_at: '2026-11-28T00:00:00.000Z'
		});
		expect(await loadUserAt(event, new Date())).toMatchObject({ ready: true });
	});

	it('does not set an editor’s name that has been checked, but says which it would be', async () => {
		await signIn('a@example.com');
		const input = {
			'bichig.given': toScript('bolud'),
			'bichig.father': toScript('dorji')
		};
		await db
			.prepare(
				"UPDATE users SET role = 'editor', name = ?, verified = '{}', terms_at = 'now' WHERE id = 2"
			)
			.bind(JSON.stringify({ bichig: { given: toScript('bayar'), father: toScript('dorji') } }))
			.run();
		const { name: before } = (await first<{ name: string }>(
			db,
			'SELECT name FROM users WHERE id = 2'
		))!;
		expect(await setName(db, 2, input)).toMatchObject({
			ok: false,
			errors: [],
			values: input,
			locked: { bichig: { given: toScript('bolud') } }
		});
		expect(await setName(db, 2, { 'bichig.given': 'Bolud' })).not.toHaveProperty('locked');
		expect(await first(db, 'SELECT name FROM users WHERE id = 2')).toEqual({ name: before });
	});
});

describe('sign out', () => {
	it('ends this session, or every one', async () => {
		const a = await signIn('a@example.com');
		const b = await signIn('a@example.com');
		await signOut(db, env, a.cookies);
		expect(a.cookies.get(SESSION_COOKIE)).toBeUndefined();
		expect(await loadUserAt(fakeEvent(db, a.cookies), new Date())).toBeNull();
		expect(await loadUserAt(fakeEvent(db, b.cookies), new Date())).not.toBeNull();
		const c = await signIn('a@example.com');
		await signOutEverywhere(db, env, c.cookies, 2);
		expect(await loadUserAt(fakeEvent(db, b.cookies), new Date())).toBeNull();
		expect(await all(db, 'SELECT * FROM sessions')).toEqual([]);
	});
});

describe('passkeys', () => {
	async function editor() {
		const s = await signIn('ed@example.com');
		await db.prepare("UPDATE users SET role = 'editor' WHERE id = 2").run();
		const reload = async () => (await loadUserAt(fakeEvent(db, s.cookies), new Date()))!;
		return { ...s, reload };
	}

	async function register(cookies: FakeCookies, user: SessionUser, device: Authenticator) {
		const begun = await beginPasskeyRegistration(db, env, cookies, user);
		if (!begun.ok) return begun;
		expect(cookies.get(CHALLENGE_COOKIE)).toMatch(/^[\w-]{43}$/);
		return finishPasskeyRegistration(db, env, cookies, user, {
			response: await device.register(begun.options.challenge),
			name: 'Phone'
		});
	}

	async function check(cookies: FakeCookies, user: SessionUser, device: Authenticator) {
		const begun = await beginPasskeyCheck(db, env, cookies, user);
		if (!begun.ok) return begun;
		return finishPasskeyCheck(
			db,
			env,
			cookies,
			user,
			await device.authenticate(begun.options.challenge)
		);
	}

	it('registers a passkey, confirms it, and the session is fresh for editor actions', async () => {
		const { cookies, reload } = await editor();
		const device = await new Authenticator(ORIGIN).init();
		let user = await reload();
		expect(await beginPasskeyCheck(db, env, cookies, user)).toEqual({ ok: false, code: 'none' });

		const begun = await beginPasskeyRegistration(db, env, cookies, user);
		expect(begun.ok && begun.options.user.name).toBe('#2');
		const added = await finishPasskeyRegistration(db, env, cookies, user, {
			response: await device.register(begun.ok ? begun.options.challenge : ''),
			name: 'Phone'
		});
		expect(added.ok).toBe(true);
		expect(cookies.get(CHALLENGE_COOKIE)).toBeUndefined();
		expect(await listPasskeys(db, 2)).toMatchObject([{ name: 'Phone', usedAt: null }]);
		expect((await reload()).passkeyFresh).toBe(false);

		expect(await check(cookies, user, device)).toMatchObject({ ok: true });
		user = await reload();
		expect(user.passkeyFresh).toBe(true);
		expect((await listPasskeys(db, 2))[0].usedAt).not.toBeNull();

		const now = Date.now();
		expect(
			(await loadUserAt(fakeEvent(db, cookies), new Date(now + 11.9 * 3600e3)))!.passkeyFresh
		).toBe(true);
		expect(
			(await loadUserAt(fakeEvent(db, cookies), new Date(now + 12.1 * 3600e3)))!.passkeyFresh
		).toBe(false);
	});

	it('adds or removes a passkey on an account that has one only after confirming one', async () => {
		const { cookies, reload } = await editor();
		const phone = await new Authenticator(ORIGIN).init();
		const laptop = await new Authenticator(ORIGIN).init();
		expect((await register(cookies, await reload(), phone)).ok).toBe(true);

		const stale = await reload();
		expect(await register(cookies, stale, laptop)).toEqual({ ok: false, code: 'passkey-needed' });
		const [only] = await listPasskeys(db, 2);
		expect(await removePasskey(db, env, cookies, stale, only.id)).toEqual({
			ok: false,
			code: 'passkey-needed'
		});

		expect((await check(cookies, stale, phone)).ok).toBe(true);
		const fresh = await reload();
		expect((await register(cookies, fresh, laptop)).ok).toBe(true);
		expect(await listPasskeys(db, 2)).toHaveLength(2);
		expect(await register(cookies, fresh, laptop)).toEqual({ ok: false, code: 'invalid' });
		expect(await removePasskey(db, env, cookies, fresh, only.id)).toEqual({ ok: true });
		expect(await listPasskeys(db, 2)).toHaveLength(1);
	});

	it('needs the check within five minutes, though editor actions take it for twelve hours', async () => {
		const { cookies, reload } = await editor();
		const phone = await new Authenticator(ORIGIN).init();
		const laptop = await new Authenticator(ORIGIN).init();
		await register(cookies, await reload(), phone);
		expect((await check(cookies, await reload(), phone)).ok).toBe(true);
		const later = new Date(Date.now() + 6 * 60_000);
		const user = (await loadUserAt(fakeEvent(db, cookies), later))!;
		expect(user.passkeyFresh).toBe(true);
		expect(await passkeyRecent(db, env, cookies, user, later)).toBe(false);

		expect(await beginPasskeyRegistration(db, env, cookies, user, later)).toEqual({
			ok: false,
			code: 'passkey-needed'
		});
		const [only] = await listPasskeys(db, 2);
		expect(await removePasskey(db, env, cookies, user, only.id, {}, later)).toEqual({
			ok: false,
			code: 'passkey-needed'
		});
		// Within the five minutes it goes through.
		const begun = await beginPasskeyRegistration(db, env, cookies, user);
		const response = await laptop.register(begun.ok ? begun.options.challenge : '');
		const late = new Date(Date.now() + 4 * 60_000);
		expect(
			await finishPasskeyRegistration(db, env, cookies, user, { response }, late)
		).toMatchObject({ ok: true });
		expect(await deleteAccount(db, env, cookies, user, later)).toEqual({
			ok: false,
			code: 'passkey-needed'
		});
	});

	it('mails a notice when a passkey is added or removed', async () => {
		const { cookies, reload } = await editor();
		const phone = await new Authenticator(ORIGIN).init();
		const laptop = await new Authenticator(ORIGIN).init();
		const notices: { email: string; notice: string; locale: string; key: string }[] = [];
		const notify = (_env: unknown, input: (typeof notices)[number]) => {
			notices.push(input);
			return Promise.resolve({ via: 'console' as const });
		};
		const user = await reload();
		const first = await beginPasskeyRegistration(db, env, cookies, user);
		const added = await finishPasskeyRegistration(
			db,
			env,
			cookies,
			user,
			{ response: await phone.register(first.ok ? first.options.challenge : ''), locale: 'en' },
			new Date(),
			{ notify }
		);
		expect(added.ok).toBe(true);
		await check(cookies, user, phone);
		const second = await beginPasskeyRegistration(db, env, cookies, user);
		await finishPasskeyRegistration(
			db,
			env,
			cookies,
			user,
			{ response: await laptop.register(second.ok ? second.options.challenge : '') },
			new Date(),
			{ notify }
		);
		const [one] = await listPasskeys(db, 2);
		await removePasskey(db, env, cookies, user, one.id, { locale: 'mn-Mong' }, new Date(), {
			notify
		});
		expect(notices.map((n) => [n.email, n.notice, n.locale])).toEqual([
			['ed@example.com', 'passkey-added', 'en'],
			['ed@example.com', 'passkey-added', 'mn-MN'],
			['ed@example.com', 'passkey-removed', 'mn-Mong']
		]);
		expect(new Set(notices.map((n) => n.key)).size).toBe(3);
		expect(notices.every((n) => /^passkey-(added|removed)-[0-9a-f]{32}$/.test(n.key))).toBe(true);

		// A notice that cannot go out is logged without the address, and the change stands.
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const [left] = await listPasskeys(db, 2);
		const failing = () => Promise.reject(new Error('ed@example.com bounced'));
		expect(
			await removePasskey(db, env, cookies, user, left.id, {}, new Date(), { notify: failing })
		).toEqual({ ok: true });
		expect(log.mock.calls.flat().join(' ')).not.toContain('ed@example.com');
		log.mockRestore();
	});

	it('refuses a missing or reused challenge, a replay, someone else’s passkey and garbage', async () => {
		const { cookies, reload } = await editor();
		const device = await new Authenticator(ORIGIN).init();
		const user = await reload();
		await register(cookies, user, device);

		const begun = await beginPasskeyCheck(db, env, cookies, user);
		const answer = await device.authenticate(begun.ok ? begun.options.challenge : '');
		const stolen = cookies.get(CHALLENGE_COOKIE)!;
		expect((await finishPasskeyCheck(db, env, cookies, user, answer)).ok).toBe(true);
		expect(await finishPasskeyCheck(db, env, cookies, user, answer)).toEqual({
			ok: false,
			code: 'challenge'
		});
		cookies.jar.set(CHALLENGE_COOKIE, stolen);
		expect(await finishPasskeyCheck(db, env, cookies, user, answer)).toEqual({
			ok: false,
			code: 'challenge'
		});

		await beginPasskeyCheck(db, env, cookies, user);
		expect(await finishPasskeyCheck(db, env, cookies, user, answer)).toEqual({
			ok: false,
			code: 'invalid'
		});
		await beginPasskeyCheck(db, env, cookies, user);
		expect(await finishPasskeyCheck(db, env, cookies, user, { nope: 1 })).toEqual({
			ok: false,
			code: 'invalid'
		});

		// Another person's challenge cookie does not answer for this one.
		const other = await signIn('other@example.com');
		const theirs = other.user!;
		const theirDevice = await new Authenticator(ORIGIN).init();
		await register(other.cookies, theirs, theirDevice);
		const theirBegin = await beginPasskeyCheck(db, env, other.cookies, theirs);
		cookies.jar.set(CHALLENGE_COOKIE, other.cookies.get(CHALLENGE_COOKIE)!);
		const theirAnswer = await theirDevice.authenticate(
			theirBegin.ok ? theirBegin.options.challenge : ''
		);
		expect(await finishPasskeyCheck(db, env, cookies, user, theirAnswer)).toEqual({
			ok: false,
			code: 'challenge'
		});
	});

	it('refuses an expired challenge', async () => {
		const { cookies, reload } = await editor();
		const device = await new Authenticator(ORIGIN).init();
		const user = await reload();
		await register(cookies, user, device);
		const begun = await beginPasskeyCheck(db, env, cookies, user);
		const answer = await device.authenticate(begun.ok ? begun.options.challenge : '');
		const late = new Date(Date.now() + 5 * 60_000 + 1000);
		expect(await finishPasskeyCheck(db, env, cookies, user, answer, late)).toEqual({
			ok: false,
			code: 'challenge'
		});
	});
});

describe('deleteAccount', () => {
	it('removes the address, sessions and passkeys, keeps the name, shows the number', async () => {
		const { cookies, user } = await signIn('a@example.com');
		await setName(db, 2, { 'bichig.given': toScript('bayar'), 'bichig.father': toScript('dorji') });
		await db
			.prepare(
				"INSERT INTO passkeys (id, user_id, public_key, counter, created_at) VALUES ('k', 2, 'p', 0, 'now')"
			)
			.run();
		expect(await deleteAccount(db, env, cookies, { ...user!, passkeyFresh: true })).toEqual({
			ok: false,
			code: 'passkey-needed'
		});
		await db
			.prepare('UPDATE sessions SET passkey_at = ? WHERE user_id = 2')
			.bind(new Date().toISOString())
			.run();
		expect(await deleteAccount(db, env, cookies, user!)).toEqual({ ok: true });
		expect(
			await first(db, 'SELECT email, display, name IS NOT NULL AS named FROM users WHERE id = 2')
		).toEqual({ email: null, display: 'numbered', named: 1 });
		expect(await all(db, 'SELECT * FROM sessions')).toEqual([]);
		expect(await all(db, 'SELECT * FROM passkeys')).toEqual([]);
		expect(cookies.get(SESSION_COOKIE)).toBeUndefined();

		const again = await signIn('a@example.com');
		expect(again.result).toMatchObject({ ok: true, userId: 3, created: true });
	});

	it('takes the name that waits with it, and its proof', async () => {
		const { cookies, user } = await signIn('a@example.com');
		await setName(db, 2, { 'bichig.given': toScript('bayar'), 'bichig.father': toScript('dorji') });
		await db.prepare("UPDATE users SET role = 'editor', verified = '{}' WHERE id = 2").run();
		const other = { bichig: { given: toScript('bolud'), father: toScript('dorji') } };
		const proof = new File(['%PDF-1.7'], 'id.pdf');
		expect(await askForName(db, env.FILES, 2, other, proof)).toEqual({ ok: true });
		expect((await env.FILES.list()).objects).toHaveLength(1);
		expect(await deleteAccount(db, env, cookies, user!)).toEqual({ ok: true });
		expect(await all(db, 'SELECT * FROM name_requests')).toEqual([]);
		expect((await env.FILES.list()).objects).toEqual([]);
	});

	it('is not the owner’s to do', async () => {
		const owner: SessionUser = {
			id: 1,
			role: 'owner',
			name: null,
			display: 'named',
			ready: true,
			passkeyFresh: true
		};
		expect(await deleteAccount(db, env, new FakeCookies(), owner)).toEqual({
			ok: false,
			code: 'owner'
		});
	});
});
