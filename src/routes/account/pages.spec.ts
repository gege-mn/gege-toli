import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { first } from '#lib/server/db.ts';
import { SENT_COOKIE } from '#lib/server/account.ts';
import { FakeCookies } from '#lib/server/test/cookies.ts';
import { SESSION_COOKIE } from '#lib/server/auth/cookies.ts';
import { TEST_SITE_KEY } from '#lib/server/auth/turnstile.ts';
import { Authenticator } from '#lib/server/test/authenticator.ts';
import { freshDb } from '#lib/server/test/db.ts';
import {
	answer,
	dataOf,
	ORIGIN,
	reload,
	routeEvent,
	signedInAs,
	type Call
} from '#lib/server/test/route.ts';
import * as verifyPage from '../auth/verify/+page.server.ts';
import * as sentPage from '../signin/sent/+page.server.ts';
import * as signinPage from '../signin/+page.server.ts';
import * as signout from '../signout/+server.ts';
import * as check from './passkeys/check/+server.ts';
import * as register from './passkeys/register/+server.ts';
import * as setupPage from './setup/+page.server.ts';
import * as accountPage from './+page.server.ts';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(
		['users', 'sessions', 'login_tokens', 'passkeys', 'challenges', 'limits', 'name_requests'].map(
			(t) => db.prepare(`DELETE FROM ${t}`)
		)
	);
	for (const { key } of (await files.list()).objects) await files.delete(key);
	// Cloudflare's test secret, which this site uses on localhost, passes any token.
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.resolve(Response.json({ success: true, hostname: 'example.com' })))
	);
});
afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

const call = (c: Omit<Call, 'db'>) => routeEvent({ db, files, ...c });
type Loader = (event: never) => unknown;
const load = (page: { load: unknown }, c: Omit<Call, 'db'>) =>
	answer(() => (page.load as Loader)(call(c) as never));
const act = (page: { actions: unknown }, name: string, c: Omit<Call, 'db'>) =>
	answer(() => (page.actions as Record<string, Loader>)[name](call(c) as never));

/** A ready contributor: signed in, named, terms accepted. */
async function ready(email = 'ready@example.com', role = 'contributor') {
	const person = await signedInAs(db, email);
	await db
		.prepare(
			"UPDATE users SET name = ?, terms_at = '2026-11-27T00:00:00.000Z', role = ? WHERE id = ?"
		)
		.bind(
			JSON.stringify({ bichig: { given: toScript('bayar'), father: toScript('dorji') } }),
			role,
			person.id
		)
		.run();
	return { ...person, now: await person.user() };
}

/** Catches the link the dev server prints in its terminal. */
function terminal() {
	const lines: string[] = [];
	vi.spyOn(console, 'log').mockImplementation((...args) => void lines.push(args.join(' ')));
	return {
		link: () => {
			const found = lines.join('\n').match(/https?:\/\/\S+\/auth\/verify\?\S+/);
			if (!found) throw new Error('no link printed');
			return new URL(found[0]);
		}
	};
}

const BICHIG_NAME = {
	'bichig.given': toScript('bayar'),
	'bichig.father': toScript('dorji')
};

describe('the sign-in and account pages', () => {
	it('are kept in no cache, the browser’s included', async () => {
		const person = await ready();
		const unnamed = await signedInAs(db, 'unnamed@example.com');
		const pages: [{ load: unknown }, Omit<Call, 'db'>][] = [
			[signinPage, { path: '/en/signin' }],
			[sentPage, { path: '/en/signin/sent' }],
			[verifyPage, { path: '/en/auth/verify?token=x' }],
			[accountPage, { path: '/en/account', user: person.now, cookies: person.cookies }],
			[setupPage, { path: '/en/account/setup', user: await unnamed.user() }]
		];
		for (const [page, c] of pages) {
			const event = call(c);
			await answer(() => (page.load as Loader)(event as never));
			expect(event.headersSet['cache-control'], c.path).toBe('private, no-store');
		}
	});
});

describe('/signin', () => {
	it('gives the test site key locally and keeps only a safe redirectTo', async () => {
		const good = await load(signinPage, { path: '/en/signin?redirectTo=%2Fen%2Fw%2F5' });
		expect(good).toEqual({
			kind: 'data',
			data: { siteKey: TEST_SITE_KEY, redirectTo: '/en/w/5', signedIn: false, deleted: false }
		});
		for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', '/en/signin']) {
			const r = await load(signinPage, { path: `/signin?redirectTo=${encodeURIComponent(bad)}` });
			expect(r.kind === 'data' && r.data.redirectTo).toBe(null);
		}
	});

	it('prints the link in the terminal, carries redirectTo in it, and goes to the sent page', async () => {
		const out = terminal();
		const r = await act(signinPage, 'default', {
			path: '/mn/signin',
			form: {
				email: ' New@Example.com ',
				'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX',
				redirectTo: '/mn/w/5'
			}
		});
		expect(r).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/mn/signin/sent?redirectTo=%2Fmn%2Fw%2F5'
		});
		const link = out.link();
		expect(link.pathname).toBe('/mn/auth/verify');
		expect(link.searchParams.get('redirectTo')).toBe('/mn/w/5');
		const turnstile = vi.mocked(fetch).mock.calls[0];
		expect(turnstile[0] as string).toContain('challenges.cloudflare.com');
		expect((turnstile[1]?.body as FormData).get('remoteip')).toBe('203.0.113.7');
	});

	it('says what went wrong, and keeps the address', async () => {
		const bad = await act(signinPage, 'default', {
			path: '/en/signin',
			form: { email: 'not an address', 'cf-turnstile-response': 'x' }
		});
		expect(bad).toEqual({
			kind: 'fail',
			status: 400,
			data: { code: 'email', email: 'not an address' }
		});
		const noCheck = await act(signinPage, 'default', {
			path: '/en/signin',
			form: { email: 'a@example.com' }
		});
		expect(noCheck).toMatchObject({ kind: 'fail', status: 400, data: { code: 'turnstile' } });
		terminal();
		let last;
		for (let i = 0; i < 6; i++) {
			last = await act(signinPage, 'default', {
				path: '/en/signin',
				form: { email: 'same@example.com', 'cf-turnstile-response': 'x' }
			});
		}
		expect(last).toMatchObject({ kind: 'fail', status: 429, data: { code: 'limited' } });
	});
});

describe('/signin/sent', () => {
	it('shows the address from its short-lived cookie, and the terminal note locally', async () => {
		const out = terminal();
		const event = call({
			path: '/en/signin',
			form: { email: 'a@example.com', 'cf-turnstile-response': 'x' }
		});
		await answer(() => signinPage.actions.default(event as never));
		const set = event.cookies.sets.find((s) => s.name === SENT_COOKIE)!;
		expect(set.options).toMatchObject({ httpOnly: true, maxAge: 900, path: '/' });
		expect(out.link()).toBeTruthy();
		const r = await load(sentPage, { path: '/en/signin/sent', cookies: event.cookies });
		expect(r).toEqual({
			kind: 'data',
			data: { email: 'a@example.com', redirectTo: null, dev: true }
		});
		const elsewhere = await load(sentPage, {
			path: '/en/signin/sent',
			origin: 'https://toli.gege.mn'
		});
		expect(elsewhere).toMatchObject({ data: { email: null, dev: false } });
		// Deployed, the cookie is __Host-toli-sent, and the plain name is not read.
		const deployed = await load(sentPage, {
			path: '/en/signin/sent',
			origin: 'https://toli.gege.mn',
			cookies: new FakeCookies({
				[SENT_COOKIE]: 'a@example.com',
				'__Host-toli-sent': 'b@example.com'
			})
		});
		expect(deployed).toMatchObject({ data: { email: 'b@example.com', dev: false } });
	});
});

describe('/auth/verify', () => {
	async function link(email = 'new@example.com', redirectTo?: string) {
		const out = terminal();
		await act(signinPage, 'default', {
			path: '/en/signin',
			form: { email, 'cf-turnstile-response': 'x', ...(redirectTo ? { redirectTo } : {}) }
		});
		return out.link();
	}

	it('only looks at the token on GET, keeps it out of caches, and spends it on POST', async () => {
		const url = await link();
		const token = url.searchParams.get('token')!;
		const event = call({ path: url.pathname + url.search });
		const shown = await answer(() => verifyPage.load(event as never));
		expect(shown).toEqual({ kind: 'data', data: { token, redirectTo: null } });
		expect(event.headersSet).toMatchObject({
			'cache-control': 'private, no-store',
			'referrer-policy': 'no-referrer'
		});
		// A mail scanner opening the link twice spends nothing.
		await load(verifyPage, { path: url.pathname + url.search });
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });

		const posted = call({
			path: '/en/auth/verify',
			form: { token },
			cookies: new FakeCookies({ [SENT_COOKIE]: 'new@example.com' })
		});
		const r = await answer(() => verifyPage.actions.default(posted as never));
		expect(r).toEqual({ kind: 'redirect', status: 303, location: '/en/account/setup' });
		expect(posted.cookies.jar.has(SESSION_COOKIE)).toBe(true);
		// Signed in, the address does not wait in its cookie for the rest of the link's life.
		expect(posted.cookies.deletes).toContain(SENT_COOKIE);
		expect(posted.cookies.jar.has(SENT_COOKIE)).toBe(false);

		const again = await load(verifyPage, { path: url.pathname + url.search });
		expect(again).toEqual({ kind: 'data', data: { token: null, redirectTo: null } });
		const reused = await act(verifyPage, 'default', { path: '/en/auth/verify', form: { token } });
		expect(reused).toEqual({ kind: 'fail', status: 400, data: { code: 'invalid' } });
	});

	it('takes a new person to setup and a ready one where they were going', async () => {
		const first = await link('new@example.com', '/en/w/5');
		const r = await act(verifyPage, 'default', {
			path: '/en/auth/verify',
			form: { token: first.searchParams.get('token')!, redirectTo: '/en/w/5' }
		});
		expect(r).toMatchObject({ location: '/en/account/setup?redirectTo=%2Fen%2Fw%2F5' });

		await ready('back@example.com');
		const back = await link('back@example.com');
		const home = await act(verifyPage, 'default', {
			path: '/auth/verify',
			form: { token: back.searchParams.get('token')! }
		});
		expect(home).toMatchObject({ kind: 'redirect', location: '/' });
		const later = await link('back@example.com');
		const there = await act(verifyPage, 'default', {
			path: '/mn/auth/verify',
			form: { token: later.searchParams.get('token')!, redirectTo: '/mn/account' }
		});
		expect(there).toMatchObject({ kind: 'redirect', location: '/mn/account' });
	});

	it('refuses a blocked account', async () => {
		const person = await ready('blocked@example.com');
		await db
			.prepare("UPDATE users SET blocked_at = '2026-11-27' WHERE id = ?")
			.bind(person.id)
			.run();
		const out = terminal();
		await act(signinPage, 'default', {
			path: '/en/signin',
			form: { email: 'blocked@example.com', 'cf-turnstile-response': 'x' }
		});
		expect(() => out.link()).toThrow();
	});
});

describe('/signout', () => {
	it('ends the session on POST, back home in the same language; a GET signs nobody out', async () => {
		const person = await ready();
		const get = await answer(() =>
			signout.GET(call({ path: '/en/signout', cookies: person.cookies }) as never)
		);
		expect(get).toMatchObject({ kind: 'redirect', location: '/en' });
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 1 });
		const post = await answer(() =>
			signout.POST(call({ path: '/en/signout', form: {}, cookies: person.cookies }) as never)
		);
		expect(post).toMatchObject({ kind: 'redirect', status: 303, location: '/en' });
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
	});
});

describe('/account/setup', () => {
	it('sends the signed-out to sign in and the ready on, each in their language', async () => {
		expect(await load(setupPage, { path: '/mn/account/setup' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/mn/signin?redirectTo=%2Fmn%2Faccount%2Fsetup'
		});
		const person = await ready();
		expect(
			await load(setupPage, {
				path: '/en/account/setup?redirectTo=%2Fen%2Fw%2F5',
				user: person.now
			})
		).toMatchObject({ kind: 'redirect', location: '/en/w/5' });
	});

	it('puts each problem next to its field, and needs the terms', async () => {
		const person = await signedInAs(db, 'new@example.com');
		const user = await person.user();
		const r = await act(setupPage, 'default', {
			path: '/en/account/setup',
			user,
			form: {
				'bichig.given': 'Bayar',
				'cyrillic.given': 'Bayar',
				'latin.father': 'Dorj',
				'bichig.father': '',
				display: 'named'
			}
		});
		expect(r.kind).toBe('fail');
		const data = dataOf<{ errors: { code: string; field?: string }[] }>(r);
		expect(data).toMatchObject({ terms: false, termsMissing: true, display: 'named' });
		const codes = data.errors.map((e) => `${e.code}:${e.field ?? ''}`);
		expect(codes).toEqual(
			expect.arrayContaining([
				'script:bichig.given',
				'script:cyrillic.given',
				'missing:latin.given',
				'missing:bichig.father'
			])
		);
		expect((await reload(db, person.cookies)).ready).toBe(false);
	});

	it('takes a given and a father’s name, and leaves the rest for the account page', async () => {
		const person = await signedInAs(db, 'new@example.com');
		const r = await act(setupPage, 'default', {
			path: '/en/account/setup',
			user: await person.user(),
			form: {
				...BICHIG_NAME,
				'bichig.family': toScript('borjigin'),
				'bichig.middle': toScript('bolud'),
				display: 'named',
				terms: 'yes'
			}
		});
		expect(r).toMatchObject({ kind: 'redirect', status: 303 });
		expect((await reload(db, person.cookies)).name).toEqual({
			bichig: { given: BICHIG_NAME['bichig.given'], father: BICHIG_NAME['bichig.father'] }
		});
	});

	it('is not a second way to change a name', async () => {
		const person = await ready('editor@example.com', 'editor');
		const r = await act(setupPage, 'default', {
			path: '/en/account/setup',
			user: person.now,
			form: { ...BICHIG_NAME, 'bichig.given': toScript('sarangerel'), terms: 'yes' }
		});
		expect(r).toMatchObject({ kind: 'redirect', status: 303 });
		expect((await reload(db, person.cookies)).name).toEqual(person.now.name);
	});

	it('reads a romanized part when the page ran without JavaScript, and saves all of it', async () => {
		const person = await signedInAs(db, 'new@example.com');
		const r = await act(setupPage, 'default', {
			path: '/mn/account/setup',
			user: await person.user(),
			form: {
				'bichig.given': '',
				'bichig.given.roman': 'bayar',
				'bichig.father': BICHIG_NAME['bichig.father'],
				'cyrillic.given': 'Баяр',
				'cyrillic.father': 'Дорж',
				display: 'numbered',
				terms: 'yes',
				redirectTo: '/mn/w/5'
			}
		});
		expect(r).toEqual({ kind: 'redirect', status: 303, location: '/mn/w/5' });
		const user = await reload(db, person.cookies);
		expect(user).toMatchObject({ ready: true, display: 'numbered' });
		expect(user.name?.bichig).toEqual({
			given: toScript('bayar'),
			father: toScript('dorji')
		});
		expect(user.name?.cyrillic).toEqual({ given: 'Баяр', father: 'Дорж' });
	});
});

describe('/account', () => {
	it('needs a signed-in, ready person', async () => {
		expect(await load(accountPage, { path: '/en/account' })).toMatchObject({
			location: '/en/signin?redirectTo=%2Fen%2Faccount'
		});
		const person = await signedInAs(db, 'new@example.com');
		expect(await load(accountPage, { path: '/account', user: await person.user() })).toMatchObject({
			location: '/account/setup?redirectTo=%2Faccount'
		});
	});

	it('shows the number, role, name and passkeys', async () => {
		const person = await ready('editor@example.com', 'editor');
		const r = await load(accountPage, { path: '/en/account', user: person.now });
		expect(r).toMatchObject({
			kind: 'data',
			data: {
				number: person.id,
				role: 'editor',
				display: 'named',
				passkeys: [],
				passkeyFresh: false,
				editor: true,
				check: false,
				values: { 'bichig.given': toScript('bayar'), 'cyrillic.given': '' }
			}
		});
	});

	it('changes the name, reporting each problem at its field', async () => {
		const person = await ready();
		const bad = await act(accountPage, 'name', {
			path: '/en/account',
			user: person.now,
			form: { 'bichig.given': '', 'bichig.father': BICHIG_NAME['bichig.father'] }
		});
		expect(bad).toMatchObject({ kind: 'fail', status: 400, data: { form: 'name' } });
		expect(dataOf<{ errors: unknown[] }>(bad).errors).toContainEqual({
			code: 'missing',
			field: 'bichig.given'
		});
		const good = await act(accountPage, 'name', {
			path: '/en/account',
			user: person.now,
			form: { ...BICHIG_NAME, 'bichig.given': toScript('sarangerel') }
		});
		expect(good).toEqual({ kind: 'data', data: { form: 'name', saved: true } });
		expect((await reload(db, person.cookies)).name?.bichig.given).toBe(toScript('sarangerel'));
	});

	describe('of an editor whose name was checked', () => {
		const other = { ...BICHIG_NAME, 'bichig.given': toScript('sarangerel') };
		const pdf = () => new File(['%PDF-1.7'], 'id.pdf', { type: 'application/pdf' });

		async function checked() {
			const person = await ready('editor@example.com', 'editor');
			await db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").bind(person.id).run();
			const name = (form: NonNullable<Call['form']>, headers = {}) =>
				act(accountPage, 'name', { path: '/en/account', user: person.now, form, headers });
			const shown = async () =>
				dataOf<{ nameLocked: boolean; nameAsked: unknown }>(
					await load(accountPage, { path: '/en/account', user: person.now })
				);
			return { ...person, name, shown };
		}

		it('takes another name only with proof, and keeps the old one until it is accepted', async () => {
			const person = await checked();
			expect(await person.shown()).toMatchObject({ nameLocked: true, nameAsked: null });
			expect(await person.name(other)).toMatchObject({
				kind: 'fail',
				status: 400,
				data: { form: 'name', proof: 'proof', values: other, errors: [] }
			});
			expect(await person.name({ ...BICHIG_NAME, proof: pdf() })).toMatchObject({
				data: { proof: 'same' }
			});
			expect(await person.name({ 'bichig.given': '', proof: pdf() })).toMatchObject({
				kind: 'fail',
				data: { errors: [{ code: 'missing' }, { code: 'father-or-family' }] }
			});
			expect((await files.list()).objects).toEqual([]);

			expect(await person.name({ ...other, proof: pdf() })).toEqual({
				kind: 'data',
				data: { form: 'name', sent: true }
			});
			expect(await person.shown()).toMatchObject({
				nameLocked: true,
				values: BICHIG_NAME,
				nameAsked: { waits: true, reason: null, values: other }
			});
			expect((await reload(db, person.cookies)).name).toEqual(person.now.name);
			expect(await person.name({ ...other, proof: pdf() })).toMatchObject({
				data: { proof: 'open' }
			});
		});

		it('takes it back', async () => {
			const person = await checked();
			await person.name({ ...other, proof: pdf() });
			const back = () =>
				act(accountPage, 'withdrawName', { path: '/en/account', user: person.now, form: {} });
			expect(await back()).toEqual({ kind: 'data', data: { form: 'name', withdrawn: true } });
			expect(await person.shown()).toMatchObject({ nameAsked: null });
			expect((await files.list()).objects).toEqual([]);
			expect(await back()).toEqual({
				kind: 'fail',
				status: 409,
				data: { form: 'name', gone: true }
			});
		});

		it('does not read a file far too large', async () => {
			const person = await checked();
			const event = call({
				path: '/en/account',
				user: person.now,
				form: { ...other, proof: pdf() },
				headers: { 'content-length': String(50 * 1024 * 1024) }
			});
			const read = vi.spyOn(event.request, 'formData');
			expect(await answer(() => accountPage.actions.name(event as never))).toEqual({
				kind: 'fail',
				status: 413,
				data: { form: 'name', proof: 'too-large' }
			});
			expect(read).not.toHaveBeenCalled();
		});
	});

	it('switches between named and numbered', async () => {
		const person = await ready();
		const r = await act(accountPage, 'display', {
			path: '/en/account',
			user: person.now,
			form: { display: 'numbered' }
		});
		expect(r).toEqual({ kind: 'data', data: { form: 'display', saved: true } });
		expect((await reload(db, person.cookies)).display).toBe('numbered');
		const odd = await act(accountPage, 'display', {
			path: '/en/account',
			user: person.now,
			form: { display: 'famous' }
		});
		expect(odd).toMatchObject({ kind: 'fail', status: 400 });
	});

	it('deletes the account only when asked in so many words, keeping its number', async () => {
		const person = await ready();
		const unsure = await act(accountPage, 'delete', {
			path: '/en/account',
			user: person.now,
			form: {},
			cookies: person.cookies
		});
		expect(unsure).toEqual({ kind: 'fail', status: 400, data: { form: 'delete', code: 'unsure' } });
		const r = await act(accountPage, 'delete', {
			path: '/mn/account',
			user: person.now,
			form: { sure: 'yes' },
			cookies: person.cookies
		});
		expect(r).toEqual({ kind: 'redirect', status: 303, location: '/mn/signin?deleted' });
		expect(await first(db, 'SELECT email FROM users WHERE id = ?', person.id)).toEqual({
			email: null
		});
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
	});

	it('deletes the account of someone who never finished setting it up', async () => {
		// They signed in, then turned the terms down: their address is still theirs to take away.
		const person = await signedInAs(db, 'declined@example.com');
		const r = await act(accountPage, 'delete', {
			path: '/en/account',
			user: await person.user(),
			form: { sure: 'yes' },
			cookies: person.cookies
		});
		expect(r).toEqual({ kind: 'redirect', status: 303, location: '/en/signin?deleted' });
		expect(await first(db, 'SELECT email FROM users WHERE id = ?', person.id)).toEqual({
			email: null
		});
	});

	it('never deletes the owner', async () => {
		const person = await ready('owner@example.com', 'owner');
		const r = await act(accountPage, 'delete', {
			path: '/en/account',
			user: person.now,
			form: { sure: 'yes' },
			cookies: person.cookies
		});
		expect(r).toEqual({ kind: 'fail', status: 403, data: { form: 'delete', code: 'owner' } });
	});

	it('signs out everywhere', async () => {
		const person = await ready();
		await signedInAs(db, 'ready@example.com');
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 2 });
		const r = await act(accountPage, 'everywhere', {
			path: '/en/account',
			user: person.now,
			form: {},
			cookies: person.cookies
		});
		expect(r).toMatchObject({ kind: 'redirect', location: '/en' });
		expect(await first(db, 'SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
	});

	it('goes straight back from ?passkey=1 when the passkey check is recent', async () => {
		const person = await ready('editor@example.com', 'editor');
		const r = await load(accountPage, {
			path: '/en/account?passkey=1&redirectTo=%2Fen%2Fw%2F5',
			user: { ...person.now, passkeyFresh: true }
		});
		expect(r).toEqual({ kind: 'redirect', status: 303, location: '/en/w/5' });
		const stale = await load(accountPage, {
			path: '/en/account?passkey=1&redirectTo=https%3A%2F%2Fevil.example',
			user: person.now
		});
		expect(stale).toMatchObject({ kind: 'data', data: { check: true, redirectTo: null } });
	});
});

describe('the passkey endpoints', () => {
	const json = (step: object, c: Omit<Call, 'db' | 'json'>) =>
		call({ ...c, json: step, headers: { origin: ORIGIN, ...c.headers } });
	const post = async (
		handler: { POST: (event: never) => Response | Promise<Response> },
		event: ReturnType<typeof call>
	) => {
		const response = await handler.POST(event as never);
		return { status: response.status, body: await response.json<Record<string, unknown>>() };
	};

	it('take JSON from this site only, from someone signed in', async () => {
		const person = await ready();
		const foreign = await post(
			register,
			json(
				{ step: 'begin' },
				{
					path: '/account/passkeys/register',
					user: person.now,
					cookies: person.cookies,
					headers: { origin: 'https://evil.example' }
				}
			)
		);
		expect(foreign).toEqual({ status: 403, body: { ok: false, code: 'origin' } });
		const asForm = await post(
			register,
			call({
				path: '/account/passkeys/register',
				form: { step: 'begin' },
				headers: { origin: ORIGIN },
				user: person.now
			})
		);
		expect(asForm.status).toBe(403);
		const signedOut = await post(
			register,
			json({ step: 'begin' }, { path: '/account/passkeys/register' })
		);
		expect(signedOut).toEqual({ status: 401, body: { ok: false, code: 'signed-out' } });
		const odd = await post(
			register,
			json({ step: 'sideways' }, { path: '/account/passkeys/register', user: person.now })
		);
		expect(odd.status).toBe(400);
	});

	it('add a passkey, confirm it, and then let it be renamed and removed', async () => {
		const person = await ready('editor@example.com', 'editor');
		const key = await new Authenticator(ORIGIN).init();
		const path = '/account/passkeys/register';
		const begun = await post(
			register,
			json({ step: 'begin' }, { path, user: person.now, cookies: person.cookies })
		);
		expect(begun.status).toBe(200);
		const options = begun.body.options as { challenge: string };
		const done = await post(
			register,
			json(
				{ step: 'finish', response: await key.register(options.challenge), name: 'Laptop' },
				{ path, user: person.now, cookies: person.cookies }
			)
		);
		expect(done).toMatchObject({ status: 200, body: { ok: true } });

		let user = await reload(db, person.cookies);
		expect(user.passkeyFresh).toBe(false);
		const listed = await load(accountPage, { path: '/en/account', user });
		const passkeys = dataOf<{ passkeys: { id: string; name: string }[] }>(listed).passkeys;
		expect(passkeys.map((p) => p.name)).toEqual(['Laptop']);

		// With a passkey on the account, changing its passkeys needs one confirmed first.
		const early = await act(accountPage, 'remove', {
			path: '/en/account',
			user,
			cookies: person.cookies,
			form: { id: passkeys[0].id }
		});
		expect(early).toMatchObject({ kind: 'fail', status: 403, data: { code: 'passkey-needed' } });

		const checkPath = '/account/passkeys/check';
		const asked = await post(
			check,
			json({ step: 'begin' }, { path: checkPath, user, cookies: person.cookies })
		);
		const challenge = (asked.body.options as { challenge: string }).challenge;
		const confirmed = await post(
			check,
			json(
				{ step: 'finish', response: await key.authenticate(challenge) },
				{ path: checkPath, user, cookies: person.cookies }
			)
		);
		expect(confirmed).toMatchObject({ status: 200, body: { ok: true } });
		user = await reload(db, person.cookies);
		expect(user.passkeyFresh).toBe(true);

		const renamed = await act(accountPage, 'rename', {
			path: '/en/account',
			user,
			form: { id: passkeys[0].id, name: 'Phone' }
		});
		expect(renamed).toEqual({ kind: 'data', data: { form: 'passkeys', renamed: passkeys[0].id } });
		const removed = await act(accountPage, 'remove', {
			path: '/en/account',
			user,
			cookies: person.cookies,
			form: { id: passkeys[0].id }
		});
		expect(removed).toEqual({ kind: 'data', data: { form: 'passkeys', removed: true } });
	});

	it('refuse a check with a response the challenge did not ask for', async () => {
		const person = await ready();
		const key = await new Authenticator(ORIGIN).init();
		const path = '/account/passkeys/check';
		const none = await post(
			check,
			json({ step: 'begin' }, { path, user: person.now, cookies: person.cookies })
		);
		expect(none).toEqual({ status: 400, body: { ok: false, code: 'none' } });
		const forged = await post(
			check,
			json(
				{ step: 'finish', response: await key.authenticate('bm90LWEtY2hhbGxlbmdl') },
				{ path, user: person.now, cookies: person.cookies }
			)
		);
		expect(forged.status).toBe(400);
		expect(forged.body.ok).toBe(false);
	});
});
