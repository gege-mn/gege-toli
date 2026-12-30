import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { toScript } from '#lib/bichig/roman.ts';
import { m } from '#lib/paraglide/messages.js';
import type { Locale } from '#lib/paraglide/runtime.js';
import { first } from '#lib/server/db.ts';
import { getEntry } from '#lib/server/entries.ts';
import {
	addComment,
	changeDefinition,
	demote,
	editEntry,
	openRequests,
	openSuggestion,
	planRollback,
	setRole
} from '#lib/server/editorial/index.ts';
import {
	as,
	at,
	CARA,
	ED,
	EVE,
	NEW,
	OWNER,
	proposal,
	reset,
	REV,
	review,
	seed,
	word
} from '#lib/server/editorial/test/fixtures.ts';
import { sealPlan } from '#lib/server/admin/seal.ts';
import { askForName } from '#lib/server/auth/name-requests.ts';
import { setUserName } from '#lib/server/auth/store.ts';
import { readWordPost } from '#lib/server/editorial/post.ts';
import { freshDb } from '#lib/server/test/db.ts';
import type { SessionUser } from '#lib/session.ts';
import { answer } from '#lib/server/test/route.ts';
import { RAW_INVISIBLE, renderIn, snippet } from '#lib/testing/render.ts';
import { load as layoutLoadRaw } from '../../routes/admin/+layout.server.ts';
import Layout from '../../routes/admin/+layout.svelte';
import { load as overviewLoadRaw } from '../../routes/admin/+page.server.ts';
import Overview from '../../routes/admin/+page.svelte';
import {
	actions as entryActions,
	load as entryLoadRaw
} from '../../routes/admin/entry/[id]/+page.server.ts';
import Entry from '../../routes/admin/entry/[id]/+page.svelte';
import { load as peopleLoadRaw } from '../../routes/admin/people/+page.server.ts';
import People from '../../routes/admin/people/+page.svelte';
import {
	actions as personActions,
	load as personLoadRaw
} from '../../routes/admin/people/[n]/+page.server.ts';
import Person from '../../routes/admin/people/[n]/+page.svelte';
import { GET as proof } from '../../routes/admin/people/[n]/proof/+server.ts';
import {
	actions as rollbackActions,
	load as rollbackLoadRaw
} from '../../routes/admin/rollback/+page.server.ts';
import Rollback from '../../routes/admin/rollback/+page.svelte';
import { adminEvent, type AdminRequest } from './admin-event.test-helper.ts';
import { STEPS } from './steps.ts';
import type { LayoutServerData as LayoutData } from '../../routes/admin/$types';
import type { PageServerData as OverviewData } from '../../routes/admin/$types';
import type { PageServerData as EntryData } from '../../routes/admin/entry/[id]/$types';
import type { PageServerData as PeopleData } from '../../routes/admin/people/$types';
import type { PageServerData as PersonData } from '../../routes/admin/people/[n]/$types';
import type { PageServerData as RollbackData } from '../../routes/admin/rollback/$types';

// SvelteKit's `PageServerLoad` type forgets what each load returns.
const layoutLoad = (event: never) => layoutLoadRaw(event) as LayoutData;
const overviewLoad = (event: never) => overviewLoadRaw(event) as Promise<OverviewData>;
const entryLoad = (event: never) => entryLoadRaw(event) as Promise<EntryData>;
const peopleLoad = (event: never) => peopleLoadRaw(event) as Promise<PeopleData>;
const personLoad = (event: never) => personLoadRaw(event) as Promise<PersonData>;
const rollbackLoad = (event: never) => rollbackLoadRaw(event) as Promise<RollbackData>;

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	for (const { key } of (await files.list()).objects) await files.delete(key);
	await db.batch(
		['passkeys', 'sessions', 'challenges', 'passkey_resets'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
	// The fixture's people have no address, as deleted accounts do; these are live.
	await db.prepare("UPDATE users SET email = 'address-' || id").run();
});

const LOCALES: Locale[] = ['mn-Mong', 'mn-MN', 'en'];

type Req = Omit<AdminRequest, 'db'> & { db?: D1Database };
const ev = (path: string, r: Req) => adminEvent(path, { db, files, ...r });

/** A load's result, the layout's data with it, as the page gets them. */
async function view(path: string, load: (e: never) => unknown, r: Req) {
	const { event } = ev(path, r);
	const layout = layoutLoad(ev(path, r).event);
	return { ...layout, ...((await load(event)) as object) } as never;
}

const ASKED = {
	bichig: { given: toScript('bolud'), father: toScript('dorji') },
	cyrillic: { given: 'Болд', father: 'Дорж' }
};
const PDF = '%PDF-1.7';
const PNG = String.fromCharCode(0x89) + 'PNG\r\n' + String.fromCharCode(0x1a) + '\n';

/** An editor whose name was checked asks for another, with a file that starts like this. */
async function asksName(id: number, head = PDF) {
	await db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").bind(id).run();
	const file = new File([Uint8Array.from(head, (c) => c.charCodeAt(0))], 'proof');
	expect(await askForName(db, files, id, ASKED, file)).toEqual({ ok: true });
	const row = await first<{ id: string }>(db, 'SELECT id FROM name_requests WHERE user_id = ?', id);
	return row!.id;
}

const roleOf = async (id: number) =>
	(await first<{ role: string }>(db, 'SELECT role FROM users WHERE id = ?', id))?.role;

const attribute = (tag: string, name: string) =>
	unescaped(new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? '');
const unescaped = (html: string) =>
	html
		.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
		.replace(/&quot;/g, '"')
		.replace(/&lt;/g, '<')
		.replace(/&amp;/g, '&');

/**
 * What a browser without JavaScript would post of the page's form for `action`, untouched: each
 * field with all of its values.
 */
function posted(body: string, action: string): Record<string, string[]> {
	const form = body
		.split(/(?=<form )/)
		.find((part) => part.startsWith('<form ') && attribute(part, 'action') === action)!
		.split('</form>')[0];
	const out: Record<string, string[]> = {};
	const put = (name: string, value: string) => (out[name] ??= []).push(value);
	for (const [tag, name] of form.matchAll(/<input\b[^>]*?\sname="([^"]+)"[^>]*>/g)) {
		const picked = !/type="(?:checkbox|radio)"/.test(tag) || /\schecked/.test(tag);
		if (picked) put(name, attribute(tag, 'value') || (/type="checkbox"/.test(tag) ? 'on' : ''));
	}
	for (const [, name, text] of form.matchAll(
		/<textarea\b[^>]*?\sname="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g
	))
		put(name, unescaped(text));
	for (const [, name, options] of form.matchAll(
		/<select\b[^>]*?\sname="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g
	)) {
		const chosen = /<option [^>]*\sselected[^>]*>/.exec(options);
		if (chosen) put(name, attribute(chosen[0], 'value'));
	}
	return out;
}

type Posted = Record<string, string | readonly string[]>;

const formData = (fields: Posted) => {
	const data = new FormData();
	for (const [name, values] of Object.entries(fields)) {
		for (const value of [values].flat()) data.append(name, value);
	}
	return data;
};

/** Posts a form to an action, as `user`. */
async function post(
	path: string,
	action: ((e: never) => unknown) | undefined,
	user: SessionUser | null,
	form: Posted,
	more: Req = { user }
) {
	return answer(() => action!(ev(path, { ...more, user, form }).event));
}

describe('who may see the admin pages', () => {
	const pages = [
		['/admin', overviewLoad, {}],
		['/admin/people', peopleLoad, {}],
		['/admin/people/5', personLoad, { n: '5' }],
		['/admin/rollback', rollbackLoad, {}],
		['/admin/entry/1', entryLoad, { id: '1' }]
	] as [string, (e: never) => Promise<unknown>, Record<string, string>][];

	it('sends the signed out to sign in, in their language, and back', async () => {
		for (const [path, load, params] of pages) {
			expect(await answer(() => layoutLoad(ev(path, { user: null, params }).event))).toEqual({
				kind: 'redirect',
				status: 303,
				location: `/signin?redirectTo=${encodeURIComponent(path)}`
			});
			expect(
				await answer(() => load(ev(path, { user: null, params, locale: 'mn-MN' }).event))
			).toEqual({
				kind: 'redirect',
				status: 303,
				location: `/mn/signin?redirectTo=${encodeURIComponent(`/mn${path}`)}`
			});
		}
	});

	it('refuses contributors and reviewers with 403, on every page', async () => {
		await seed(db, word('aγula'));
		for (const user of [as(CARA), as(REV), as(NEW)]) {
			for (const [path, load, params] of pages) {
				expect(await answer(() => layoutLoad(ev(path, { user, params }).event))).toEqual({
					kind: 'error',
					status: 403
				});
				expect(await answer(() => load(ev(path, { user, params }).event))).toEqual({
					kind: 'error',
					status: 403
				});
			}
		}
	});

	it('lets editors and the owner look without a fresh passkey, and links the check', async () => {
		await seed(db, word('aγula'));
		for (const user of [as(ED, { passkeyFresh: false }), as(OWNER)]) {
			for (const [path, load, params] of pages) {
				const { event, headers } = ev(path, { user, params });
				const layout = layoutLoad(event);
				expect(layout.viewer.passkeyLink).toBe(
					`/account?passkey=1&redirectTo=${encodeURIComponent(path)}`
				);
				expect(headers['cache-control']).toBe('private, no-store');
				expect(await answer(() => load(ev(path, { user, params }).event))).toMatchObject({
					kind: 'data'
				});
			}
		}
	});

	it('sends an action without a fresh passkey to the check, and one before setup to setup', async () => {
		const path = '/admin/people/5?do=block&/block';
		const params = { n: '5' };
		expect(
			await post(
				path,
				personActions.block,
				as(ED, { passkeyFresh: false }),
				{ reason: 'r' },
				{
					user: null,
					params
				}
			)
		).toEqual({
			kind: 'redirect',
			status: 303,
			location: `/account?passkey=1&redirectTo=${encodeURIComponent('/admin/people/5?do=block')}`
		});
		expect(
			await post(
				path,
				personActions.block,
				as(ED, { ready: false }),
				{ reason: 'r' },
				{
					user: null,
					params
				}
			)
		).toEqual({
			kind: 'redirect',
			status: 303,
			location: `/account/setup?redirectTo=${encodeURIComponent('/admin/people/5?do=block')}`
		});
		expect(
			await post(path, personActions.block, as(REV), { reason: 'r' }, { user: null, params })
		).toEqual({ kind: 'error', status: 403 });
		expect(await first(db, 'SELECT blocked_at FROM users WHERE id = ?', CARA)).toEqual({
			blocked_at: null
		});
	});
});

describe('/admin', () => {
	it('counts people and shows the requests waiting for a second editor, not one’s own', async () => {
		await db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").bind(REV).run();
		await db
			.prepare(
				"INSERT INTO role_requests (subject, action, from_role, to_role, first_by, reason, state, created_at) VALUES (?, 'make-editor', 'reviewer', 'editor', ?, 'trusted', 'open', ?)"
			)
			.bind(REV, ED, '2026-11-28T00:00:00.000Z')
			.run();
		const ed = (await overviewLoad(ev('/admin', { user: as(ED) }).event)).overview;
		expect(ed.people).toMatchObject({ editor: 2, total: 7 });
		expect(ed.awaiting).toEqual([]);
		expect(ed.mine.map((r) => r.subject)).toEqual([REV]);
		const eve = (await overviewLoad(ev('/admin', { user: as(EVE) }).event)).overview;
		expect(eve.awaiting.map((r) => [r.subject, r.firstBy])).toEqual([[REV, ED]]);
		expect(eve.mine).toEqual([]);
	});

	it('shows who asks for another name, but not oneself', async () => {
		await asksName(ED);
		const asked = async (user: SessionUser) =>
			(await overviewLoad(ev('/admin', { user }).event)).overview.nameRequests.map(
				(r) => r.subject
			);
		expect(await asked(as(EVE))).toEqual([ED]);
		expect(await asked(as(OWNER))).toEqual([ED]);
		expect(await asked(as(ED))).toEqual([]);
		for (const locale of LOCALES) {
			const { body } = renderIn(
				locale,
				Overview,
				{ data: await view('/admin', overviewLoad, { user: as(EVE), locale }) } as never,
				{ path: '/admin' }
			);
			expect(body).toMatch(new RegExp(`href="[^"]*/admin/people/${ED}"`));
		}
	});
});

describe('/admin/people', () => {
	it('searches by number and filters by role and block', async () => {
		const ids = async (q: string) =>
			(await peopleLoad(ev(`/admin/people${q}`, { user: as(ED) }).event)).people.map((p) => p.id);
		expect(await ids('?q=4')).toEqual([REV]);
		expect(await ids('?role=editor')).toEqual([EVE, ED]);
		expect(await ids('?role=nonsense')).toHaveLength(7);
		expect(await ids('?blocked=1')).toEqual([]);
		const filter = (await peopleLoad(ev('/admin/people?role=x&blocked=2', { user: as(ED) }).event))
			.filter;
		expect(filter).toEqual({ q: '', role: '', blocked: '' });
	});
});

describe('/admin/people/[n]', () => {
	const load = (n: number, user: SessionUser, query = '') =>
		personLoad(ev(`/admin/people/${n}${query}`, { user, params: { n: String(n) } }).event);
	const act = (
		n: number,
		name: keyof typeof personActions,
		user: SessionUser,
		form: Record<string, string>
	) =>
		post(`/admin/people/${n}?do=${name}&/${name}`, personActions[name], user, form, {
			user,
			params: { n: String(n) }
		});

	it('is 404 for no one, and shows a step only when it is offered', async () => {
		expect(await answer(() => load(99, as(ED)))).toEqual({ kind: 'error', status: 404 });
		expect(await answer(() => load(0, as(ED)))).toEqual({ kind: 'error', status: 404 });
		expect((await load(CARA, as(ED), '?do=block')).step).toBe('block');
		expect((await load(CARA, as(ED), '?do=setRole')).step).toBeNull();
		expect((await load(CARA, as(OWNER), '?do=setRole')).step).toBe('setRole');
		expect((await load(CARA, as(ED), '?do=nonsense&done=nonsense')).step).toBeNull();
		expect((await load(CARA, as(ED), '?done=blocked')).done).toBe('blocked');
	});

	it('promotes, blocks with a private reason, and refuses an empty reason', async () => {
		expect(await act(CARA, 'promote', as(ED), { reason: ' ' })).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { form: 'promote', code: 'invalid' }
		});
		// Not yet eligible: the form comes back with what was typed.
		expect(await act(CARA, 'promote', as(ED), { reason: 'good work' })).toMatchObject({
			data: { form: 'promote', values: { reason: 'good work' } }
		});
		expect(await roleOf(CARA)).toBe('contributor');
		expect(await act(CARA, 'promote', as(OWNER), { reason: 'good work' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=promoted'
		});
		expect(await roleOf(CARA)).toBe('reviewer');
		expect(await act(CARA, 'block', as(ED), { reason: 'spam, privately' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=blocked'
		});
		expect(await first(db, 'SELECT blocked_reason FROM users WHERE id = ?', CARA)).toEqual({
			blocked_reason: 'spam, privately'
		});
		const d = await load(CARA, as(EVE));
		expect(d.can.unblock).toEqual({ mode: 'direct' });
		expect(d.detail.person.blockedReason).toBe('spam, privately');
		expect(await act(CARA, 'unblock', as(EVE), { reason: 'sorry' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=unblocked'
		});
	});

	it('makes an editor only when a second editor agrees, never the same one', async () => {
		await setRole(db, as(OWNER), CARA, { to: 'reviewer' }, at('2026-01-01T00:00:00.000Z'));
		const { name } = (await load(CARA, as(ED))).detail.person;
		expect(await act(CARA, 'verify', as(ED), { name: JSON.stringify(name) })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=verified'
		});

		expect((await load(CARA, as(ED))).can.promote).toMatchObject({
			to: 'editor',
			mode: 'request',
			eligible: true
		});
		expect(await act(CARA, 'promote', as(ED), { reason: 'trusted' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=requested'
		});
		expect(await roleOf(CARA)).toBe('reviewer');
		const [request] = await openRequests(db);

		const mine = await load(CARA, as(ED));
		expect(mine.can.agree).toBeNull();
		expect(mine.can.cancel).toMatchObject({ own: true });
		expect(await act(CARA, 'agree', as(ED), { request: String(request.id) })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { code: 'same-editor' }
		});
		expect(await act(CARA, 'agree', as(EVE), { request: '999' })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { code: 'state' }
		});
		expect(await act(REV, 'agree', as(EVE), { request: String(request.id) })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { code: 'state' }
		});
		expect((await load(CARA, as(EVE))).can.agree?.id).toBe(request.id);
		expect(await act(CARA, 'agree', as(EVE), { request: String(request.id) })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=agreed'
		});
		expect(await roleOf(CARA)).toBe('editor');
		const roles = (await load(CARA, as(OWNER))).detail.roles;
		expect(roles[0]).toMatchObject({ actor: EVE, from: 'reviewer', to: 'editor', first: ED });
	});

	it('marks the whole name that was shown as checked, and not one put in its place', async () => {
		const path = '/admin/people/5?do=verify';
		const r = { user: as(ED), params: { n: String(CARA) } };
		const shown = async (form: unknown = null) =>
			renderIn('en', Person, { data: await view(path, personLoad, r), form } as never, { path })
				.body;
		const send = (body: string) =>
			post(`${path}&/verify`, personActions.verify, as(ED), posted(body, '?do=verify&/verify'), r);

		const before = await shown();
		await setUserName(db, CARA, ASKED);
		const refused = (await send(before)) as { data: unknown };
		expect(refused).toMatchObject({ kind: 'fail', status: 409, data: { code: 'stale' } });
		expect((await load(CARA, as(ED))).detail.person.verified).toBeNull();

		const again = await shown(refused.data);
		expect(again).toContain(m.admin_errorStale({}, { locale: 'en' }));
		expect(again.split('<form ')[1]).toContain('Болд Дорж');
		expect(await send(again)).toMatchObject({ location: '/admin/people/5?done=verified' });
		expect((await load(CARA, as(ED))).detail.person.verified?.by).toBe(ED);
	});

	it('says what a check, or taking it back, does to the name of an editor', async () => {
		const says = async (n: number, step: 'verify' | 'unverify', text: typeof m.admin_verify) => {
			const path = `/admin/people/${n}?do=${step}`;
			const data = await view(path, personLoad, { user: as(ED), params: { n: String(n) } });
			const { body } = renderIn('en', Person, { data, form: null } as never, { path });
			return body.split(text({}, { locale: 'en' })).length - 1;
		};
		for (const [n, editor] of [
			[EVE, true],
			[REV, false]
		] as const) {
			await db.prepare('UPDATE users SET verified = NULL WHERE id = ?').bind(n).run();
			expect(await says(n, 'verify', m.admin_pointVerifyEditor)).toBe(editor ? 2 : 0);
			expect(await says(n, 'verify', m.admin_pointVerifyWhy)).toBe(editor ? 0 : 2);
			await db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").bind(n).run();
			expect(await says(n, 'unverify', m.admin_pointUnverifyEditor)).toBe(editor ? 2 : 0);
			expect(await says(n, 'unverify', m.admin_pointUnverify)).toBe(editor ? 0 : 2);
		}
	});

	it('lets an editor withdraw a request and another decline one', async () => {
		expect(await act(EVE, 'demote', as(ED), { to: 'reviewer', reason: 'quiet' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/3?done=requested'
		});
		let [request] = await openRequests(db);
		expect(await act(EVE, 'cancel', as(ED), { request: String(request.id) })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/3?done=cancelled'
		});
		await act(EVE, 'block', as(ED), { reason: 'r' });
		[request] = await openRequests(db);
		expect(await act(EVE, 'cancel', as(OWNER), { request: String(request.id) })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/3?done=cancelled'
		});
		expect(await openRequests(db)).toEqual([]);
		expect(await roleOf(EVE)).toBe('editor');
	});

	it('sets a role, the owner’s alone', async () => {
		expect(await act(CARA, 'setRole', as(ED), { to: 'editor', reason: 'r' })).toMatchObject({
			kind: 'fail',
			status: 403
		});
		expect(await act(CARA, 'setRole', as(OWNER), { to: 'editor', reason: 'r' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=role-set'
		});
		expect(await roleOf(CARA)).toBe('editor');
	});

	it('clears passkeys with a reason, and only the owner an editor’s', async () => {
		await db
			.prepare(
				"INSERT INTO passkeys (id, user_id, public_key, counter, created_at) VALUES ('p5', 5, 'k', 0, ''), ('p3', 3, 'k', 0, '')"
			)
			.run();
		expect((await load(CARA, as(ED))).can.clearPasskeys).toBe(true);
		expect((await load(EVE, as(ED))).can.clearPasskeys).toBe(false);
		expect(await act(CARA, 'clearPasskeys', as(ED), { reason: '' })).toMatchObject({
			kind: 'fail',
			status: 400
		});
		expect(await act(CARA, 'clearPasskeys', as(ED), { reason: 'asked by phone' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/5?done=passkeys-cleared'
		});
		expect(await act(EVE, 'clearPasskeys', as(ED), { reason: 'r' })).toMatchObject({
			kind: 'fail',
			status: 403
		});
		expect(await act(EVE, 'clearPasskeys', as(OWNER), { reason: 'r' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: '/admin/people/3?done=passkeys-cleared'
		});
		const d = await load(CARA, as(EVE));
		expect(d.detail.passkeys).toBe(0);
		expect(d.detail.resets).toMatchObject([{ actor: ED, reason: 'asked by phone', removed: 1 }]);
	});
});

describe('a name asked for with proof', () => {
	const path = `/admin/people/${ED}`;
	const params = { n: String(ED) };
	const load = (user: SessionUser, query = '') =>
		personLoad(ev(path + query, { user, params }).event);
	const act = (name: keyof typeof personActions, user: SessionUser, form: Posted) =>
		post(`${path}?do=${name}&/${name}`, personActions[name], user, form, { user, params });
	const file = (user: SessionUser | null, of: string, n = ED) => {
		const { event, headers } = ev(`/admin/people/${n}/proof?of=${of}`, {
			user,
			params: { n: String(n) }
		});
		return { got: () => proof(event), headers };
	};

	it('is accepted by another editor, who gives the name and checks it anew', async () => {
		const request = await asksName(ED);
		const d = await load(as(EVE), '?do=acceptName');
		expect(d.step).toBe('acceptName');
		expect(d.detail.nameRequest).toMatchObject({
			id: request,
			type: 'application/pdf',
			values: { 'cyrillic.given': 'Болд' }
		});
		expect((await load(as(ED), '?do=acceptName')).step).toBeNull();
		expect(await act('acceptName', as(EVE), { request: 'another' })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { form: 'acceptName', code: 'state' }
		});
		expect(await act('acceptName', as(EVE), { request })).toEqual({
			kind: 'redirect',
			status: 303,
			location: `${path}?done=name-changed`
		});
		const after = await load(as(EVE), '?done=name-changed&do=acceptName');
		expect(after).toMatchObject({ done: 'name-changed', step: null });
		expect(after.detail.person.name).toMatchObject({ cyrillic: ASKED.cyrillic });
		expect(after.detail.person.verified?.by).toBe(EVE);
		expect(after.detail.nameRequest).toBeNull();
	});

	it('is declined with a reason', async () => {
		const request = await asksName(ED);
		expect(await act('declineName', as(EVE), { request, reason: ' ' })).toMatchObject({
			kind: 'fail',
			status: 400
		});
		expect(await act('declineName', as(EVE), { request, reason: 'too dark' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: `${path}?done=cancelled`
		});
		const after = await load(as(EVE));
		expect(after.detail.nameRequest).toBeNull();
		expect(after.can.decideName).toBe(false);
	});

	it('says so when the answer comes after another editor’s', async () => {
		const request = await asksName(ED);
		await act('declineName', as(EVE), { request, reason: 'too dark' });
		const late = (await act('acceptName', as(OWNER), { request })) as { data: unknown };
		expect(late).toMatchObject({ kind: 'fail', data: { code: 'state' } });
		const r = { user: as(OWNER), params };
		const data = await view(`${path}?do=acceptName`, personLoad, r);
		const { body } = renderIn('en', Person, { data, form: late.data } as never, { path });
		expect(body).toContain(m.admin_errorState({}, { locale: 'en' }));
	});

	it('shows its document to who decides, and to nobody else', async () => {
		const request = await asksName(ED);
		const { got, headers } = file(as(EVE), request);
		const response = await got();
		expect(await response.text()).toBe(PDF);
		expect(response.headers.get('content-type')).toBe('application/pdf');
		expect(response.headers.get('content-disposition')).toBe('inline');
		expect(headers['cache-control']).toBe('private, no-store');

		const refused = (user: SessionUser | null, of = request, n = ED) =>
			answer(() => file(user, of, n).got());
		expect(await refused(as(REV))).toEqual({ kind: 'error', status: 403 });
		expect(await refused(as(CARA))).toEqual({ kind: 'error', status: 403 });
		expect(await refused(null)).toMatchObject({ kind: 'redirect' });
		expect(await refused(as(EVE, { passkeyFresh: false }))).toMatchObject({
			kind: 'redirect',
			location: expect.stringContaining('passkey=1') as string
		});
		expect(await refused(as(ED))).toEqual({ kind: 'error', status: 404 });
		expect(await refused(as(EVE), 'another')).toEqual({ kind: 'error', status: 404 });
		expect(await refused(as(EVE), request, REV)).toEqual({ kind: 'error', status: 404 });
		await act('declineName', as(EVE), { request, reason: 'too dark' });
		expect(await refused(as(EVE))).toEqual({ kind: 'error', status: 404 });
	});

	it('is laid beside the name in each language, a picture as one and a PDF as a link', async () => {
		for (const [n, head] of [
			[ED, PNG],
			[EVE, PDF]
		] as const) {
			const request = await asksName(n, head);
			const shown = async (locale: Locale, user: SessionUser, query = '') => {
				const r = { user, locale, params: { n: String(n) } };
				const data = await view(`/admin/people/${n}${query}`, personLoad, r);
				return renderIn(locale, Person, { data, form: null } as never, {
					path: `/admin/people/${n}`
				}).body;
			};
			for (const locale of LOCALES) {
				const body = await shown(locale, as(OWNER));
				expect(body).not.toMatch(RAW_INVISIBLE);
				expect(body).toContain('Болд Дорж');
				expect(body).toContain(`/admin/people/${n}/proof?of=${request}`);
				expect(body.includes('<img')).toBe(n === ED);
				const asked = await shown(locale, as(OWNER), '?do=declineName');
				expect(asked).toContain('action="?do=declineName&amp;/declineName"');
				expect(asked).toContain(`name="request" value="${request}"`);
			}
			// Without a passkey checked lately the document would not come, so that is asked for instead.
			const passkey = m.admin_proofPasskey({}, { locale: 'en' });
			const stale = await shown('en', as(OWNER, { passkeyFresh: false }));
			expect(stale).not.toContain('/proof?of=');
			expect(stale).toContain(passkey);
			expect(await shown('en', as(OWNER))).not.toContain(passkey);
			const own = await shown('en', as(n, { passkeyFresh: false }));
			expect(own).not.toContain('/proof?of=');
			expect(own).not.toContain(passkey);
		}
	});
});

describe('/admin/rollback', () => {
	// Typed in Ulaanbaatar's time: midnight to midnight in UTC.
	const FROM = '2026-11-27T08:00';
	const TO = '2026-11-28T08:00';
	const ask = `?of=${EVE}&from=${FROM}&to=${TO}`;
	const dry = (user: SessionUser, query = ask, session?: string) =>
		rollbackLoad(ev(`/admin/rollback${query}`, { user, session }).event);
	const run = (user: SessionUser, form: Record<string, string>, session?: string) =>
		post(`/admin/rollback${ask}&/run`, rollbackActions.run, user, form, { user, session });

	let entry: number;
	beforeEach(async () => {
		entry = await seed(db, word('aγula'));
		await editEntry(
			db,
			as(EVE),
			entry,
			{ proposal: proposal('aγula', { pos: ['noun'] }), confirm: true, reason: 'r', version: 1 },
			at('2026-11-27T10:00:00.000Z')
		);
	});

	const sealed = async (user = as(ED)) => {
		const shown = await dry(user);
		expect(shown.plan).not.toBeNull();
		return {
			of: String(EVE),
			from: shown.plan!.from,
			to: shown.plan!.to,
			seal: shown.plan!.seal,
			reason: 'vandalism',
			code: 'other'
		};
	};

	it('shows the dry run of what was asked, and nothing before it is asked', async () => {
		expect((await dry(as(ED), '')).plan).toBeNull();
		const shown = await dry(as(ED));
		expect(shown.plan?.view.restore.map((r) => r.now.id)).toEqual([entry]);
		expect(shown.plan?.from).toBe('2026-11-27T00:00:00.000Z');
		expect((await dry(as(ED), '?of=x&from=soon&to=2026-11-28')).invalid).toEqual(['of', 'from']);
		expect((await dry(as(ED, { passkeyFresh: false }))).locked).toBe(true);
		expect((await dry(as(ED), `?of=${OWNER}&from=${FROM}&to=${TO}`)).refused?.code).toBe(
			'forbidden'
		);
	});

	it('runs what was shown, and links the rollback and the entries it changed', async () => {
		const form = await sealed();
		const r = await run(as(ED), form);
		expect(r).toMatchObject({ kind: 'redirect' });
		const id = Number((r as { location: string }).location.split('done=')[1]);
		const done = (await dry(as(ED), `?done=${id}`)).done!;
		expect(done).toMatchObject({ event: id, of: EVE, actor: ED });
		expect(done.entries.map((e) => e.id)).toEqual([entry]);
		expect((await getEntry(db, entry))?.word.pos).toBeUndefined();
	});

	it('shows what their meanings go back to, which it leaves, and which it changed when done', async () => {
		await db.batch(
			['definitions', 'definition_versions'].map((t) => db.prepare(`DELETE FROM ${t}`))
		);
		const other = await seed(db, word('dalai'));
		const change = (by: number, wordId: number, text: string, n?: number) =>
			changeDefinition(
				db,
				as(by),
				{
					wordId,
					proposal: { senses: [{ text }], ...(n && { n }) },
					version: n && 1,
					reason: 'r'
				},
				at(`2026-11-27T${n ? 13 : 12}:00:00.000Z`)
			);
		const added = await change(EVE, entry, 'өндөр газар');
		const left = await change(EVE, other, 'том ус');
		await change(ED, other, 'том нуур', left.n);
		for (const locale of LOCALES) {
			const page = await view(`/admin/rollback${ask}`, rollbackLoad, { user: as(ED), locale });
			const { body } = renderIn(locale, Rollback, { data: page, form: null } as never, {
				path: '/admin/rollback'
			});
			const part = (id: string) =>
				body.slice(body.indexOf(`id="${id}-title"`)).split('</section>')[0];
			expect(part('meanings'), locale).toMatch(/<del[^>]*>[\s\S]*?өндөр газар/);
			expect(part('meanings'), locale).toContain(`/w/${entry}"`);
			expect(part('skipped'), locale).toContain(`/w/${other}"`);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
		}
		const r = await run(as(ED), await sealed());
		const id = (r as { location: string }).location.split('done=')[1];
		const page = await view(`/admin/rollback?done=${id}`, rollbackLoad, { user: as(ED) });
		const done = (page as { done: NonNullable<RollbackData['done']> }).done;
		expect(done.definitions).toMatchObject([{ n: added.n, entry }]);
		const { body } = renderIn('en', Rollback, { data: page, form: null } as never, {
			path: '/admin/rollback'
		});
		expect(body).toContain('Meanings changed');
		expect(body).toContain(`href="/en/log/${done.definitions[0].event}"`);
	});

	it('shows and hides their comments in the window, and counts them when done', async () => {
		const asked = await openSuggestion(
			db,
			as(CARA),
			{ proposal: proposal('dalai') },
			at('2026-11-26T00:00:00.000Z')
		);
		await addComment(db, as(EVE), asked.id, 'spam', at('2026-11-27T11:00:00.000Z'));
		const shown = await dry(as(ED));
		expect(shown.plan?.view).toMatchObject({ comments: 1, requests: 0 });
		for (const locale of LOCALES) {
			const page = await view(`/admin/rollback${ask}`, rollbackLoad, { user: as(ED), locale });
			const { body } = renderIn(locale, Rollback, { data: page, form: null } as never, {
				path: '/admin/rollback'
			});
			expect(body, locale).toContain('id="comments-title"');
			expect(body, locale).toContain(locale === 'en' ? 'Comments hidden' : 'Нуух сэтгэгдэл');
			expect(body, locale).not.toContain('id="requests-title"');
		}
		const r = await run(as(ED), await sealed());
		const id = Number((r as { location: string }).location.split('done=')[1]);
		expect((await dry(as(ED), `?done=${id}`)).done).toMatchObject({ comments: 1, requests: 0 });
		expect(
			await first(
				db,
				'SELECT hidden_by, hidden_reason FROM comments WHERE suggestion_id = ?',
				asked.id
			)
		).toEqual({ hidden_by: ED, hidden_reason: 'vandalism' });
	});

	it('refuses without a reason, with an unknown code, or with a seal it did not write', async () => {
		const form = await sealed();
		expect(await run(as(ED), { ...form, reason: '' })).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { code: 'invalid' }
		});
		expect(await run(as(ED), { ...form, code: 'nonsense' })).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { code: 'invalid' }
		});
		expect(await run(as(ED), { ...form, seal: '' })).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { code: 'tampered' }
		});
		const [i, d, s] = form.seal.split('.');
		const other = (d[0] === 'a' ? 'b' : 'a') + d.slice(1);
		expect(await run(as(ED), { ...form, seal: `${i}.${other}.${s}` })).toMatchObject({
			data: { code: 'tampered' }
		});
		expect(await run(as(ED), { ...form, to: '2026-11-29T00:00' })).toMatchObject({
			data: { code: 'tampered' }
		});
		expect(await run(as(ED), form, 'another-session')).toMatchObject({
			data: { code: 'tampered' }
		});
		expect(await run(as(EVE), form)).toMatchObject({ data: { code: 'tampered' } });
		expect(await run(as(REV), form)).toEqual({ kind: 'error', status: 403 });
		expect(await first(db, "SELECT COUNT(*) AS n FROM events WHERE type = 'rollback'")).toEqual({
			n: 0
		});
	});

	it('refuses an old dry run, and one whose plan has moved since', async () => {
		const form = await sealed();
		const plan = await planRollback(db, as(ED), {
			of: EVE,
			from: form.from,
			to: form.to,
			reason: ''
		});
		const old = await sealPlan(
			'session-token',
			{ viewer: ED, of: EVE, from: form.from, to: form.to },
			plan,
			new Date(Date.now() - 31 * 60_000)
		);
		expect(await run(as(ED), { ...form, seal: old })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { code: 'expired' }
		});

		await editEntry(
			db,
			as(EVE),
			await seed(db, word('dalai')),
			{
				proposal: proposal('dalai', { kind: 'form' }),
				confirm: true,
				reason: 'r',
				version: 1
			},
			at('2026-11-27T11:00:00.000Z')
		);
		expect(await run(as(ED), form)).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { code: 'outdated' }
		});
		expect(await first(db, "SELECT COUNT(*) AS n FROM events WHERE type = 'rollback'")).toEqual({
			n: 0
		});
		expect(await run(as(ED), await sealed())).toMatchObject({ kind: 'redirect' });
	});
});

describe('/admin/entry/[id]', () => {
	const path = (id: number, a: string) => `/admin/entry/${id}?/${a}`;
	const act = (
		id: number,
		a: 'edit' | 'confirm' | 'reject',
		user: SessionUser,
		form: Posted,
		query = ''
	) => post(path(id, a) + query, entryActions[a], user, form, { user, params: { id: String(id) } });
	const load = (id: number, user: SessionUser, query = '') =>
		entryLoad(ev(`/admin/entry/${id}${query}`, { user, params: { id: String(id) } }).event);

	it('is 404 for no entry, and gives the form as the entry is', async () => {
		expect(await answer(() => load(99, as(ED)))).toEqual({ kind: 'error', status: 404 });
		const id = await seed(
			db,
			word('aγula', { cyrillic: ['уул', 'уулын'], misspellings: undefined })
		);
		const d = await load(id, as(ED), '?done=pending&s=3');
		expect(d.start).toMatchObject({ roman: 'aγula', cyrillic: ['уул', 'уулын'], kind: 'word' });
		expect([d.done, d.suggestion, d.entry.version, d.entry.needsSecond, d.entry.mine]).toEqual([
			'pending',
			3,
			1,
			false,
			false
		]);
	});

	it('confirms with the version looked at, edits and rejects with a reason too', async () => {
		const id = await seed(db, word('aγula'));
		const edit = {
			roman: 'aγula',
			cyrillic: 'уул',
			kind: 'word',
			pos: 'noun',
			reason: 'pos'
		};
		expect(await act(id, 'edit', as(ED), edit)).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { form: 'edit', errors: { form: 'invalid' } }
		});
		expect(await act(id, 'edit', as(ED), { ...edit, version: '1' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: `/admin/entry/${id}?done=applied`
		});
		expect(await act(id, 'edit', as(ED), { ...edit, pos: 'verb', version: '1' })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { errors: { form: 'stale' }, values: { form: { pos: ['verb'] }, reason: 'pos' } }
		});
		expect(
			await act(id, 'edit', as(ED), { ...edit, roman: '', reason: ' ', version: '2' })
		).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { errors: { bichig: 'required', words: 'required' }, values: { reason: '' } }
		});
		expect((await load(id, as(ED))).entry).toMatchObject({
			word: { status: 'unchecked', pos: ['noun'] },
			mine: false
		});
		expect(await act(id, 'confirm', as(ED), { version: '1' })).toMatchObject({
			kind: 'fail',
			status: 409,
			data: { form: 'confirm', code: 'stale' }
		});
		expect(await act(id, 'confirm', as(ED), { version: '2' })).toEqual({
			kind: 'redirect',
			status: 303,
			location: `/admin/entry/${id}?done=applied`
		});
		const mine = await load(id, as(ED));
		expect(mine.entry).toMatchObject({
			word: { status: 'checked', reviews: [{ by: ED }] },
			mine: true,
			confirmed: false,
			needsSecond: false
		});
		expect(await load(id, as(EVE))).toMatchObject({
			entry: { mine: false, confirmed: true, needsSecond: true }
		});
		const confirmed = { ...edit, pos: 'verb', pos2: 'noun', version: '3' };
		await act(id, 'edit', as(ED), { ...confirmed, confirm: 'on' });
		expect((await load(id, as(ED))).entry.word).toMatchObject({
			pos: ['verb', 'noun'],
			status: 'checked'
		});
		await act(id, 'edit', as(ED), { ...confirmed, version: '4' });
		expect((await load(id, as(ED))).entry.word).toMatchObject({ status: 'unchecked' });
	});

	it('goes back to the queue it was opened from once the change is made, and only there', async () => {
		const [first, second, third] = [
			await seed(db, word('aγula')),
			await seed(db, word('nom', { cyrillic: ['ном'] })),
			await seed(db, word('ger', { cyrillic: ['гэр'], status: 'checked', reviews: [review(EVE)] }))
		];
		const queue = `/review?tab=unchecked&at=${first}`;
		const query = `&redirectTo=${encodeURIComponent(queue)}`;
		expect((await load(first, as(ED), `?${query.slice(1)}`)).back).toBe(queue);
		expect((await load(first, as(ED), '?redirectTo=//evil.example')).back).toBeNull();
		const toQueue = { kind: 'redirect', status: 303, location: queue };
		const change = { roman: 'aγula', cyrillic: 'уул', kind: 'word', pos: 'noun', reason: 'pos' };
		expect(await act(first, 'edit', as(ED), { ...change, version: '1' }, query)).toEqual(toQueue);
		expect(await act(first, 'confirm', as(ED), { version: '2' }, query)).toEqual(toQueue);
		const reject = { version: '1', reason: 'no such word' };
		expect(await act(second, 'reject', as(ED), reject, query)).toEqual(toQueue);
		// One that waits for a second editor is said on the page: nothing has changed yet.
		expect(await act(third, 'reject', as(ED), reject, query)).toMatchObject({
			location: expect.stringMatching(`^/admin/entry/${third}\\?done=pending&s=\\d+$`) as string
		});
		const elsewhere = '&redirectTo=https://evil.example/';
		expect(await act(first, 'confirm', as(EVE), { version: '3' }, elsewhere)).toMatchObject({
			location: `/admin/entry/${first}?done=applied`
		});

		// Its forms keep the way back, and there is a link there for whoever changes nothing.
		for (const locale of LOCALES) {
			const at = `/admin/entry/${third}?${query.slice(1)}`;
			const params = { id: String(third) };
			const data = await view(at, entryLoad, { user: as(EVE), params, locale });
			const { body } = renderIn(locale, Entry, { data, form: null } as never, { path: at });
			const kept = `redirectTo=${encodeURIComponent(queue)}`;
			for (const action of ['edit', 'reject'])
				expect(body, locale).toContain(`action="?/${action}&amp;${kept}"`);
			expect(body).toContain(`href="${queue.replace('&', '&amp;')}"`);
		}
	});

	it('gives an entry back as it is when its form is posted untouched', async () => {
		const aimag = await seed(
			db,
			word('dorunaγobi', { cyrillic: ['Дорноговь'], names: ['aimag', 'place'], en: 'Dornogovi' })
		);
		const ids = [
			await seed(
				db,
				word('usu', {
					cyrillic: ['ус', 'жижиг, дунд ус'],
					short: ['Ж.У'],
					en: 'water',
					pos: ['noun'],
					misspellings: [{ roman: 'uso', bichig: toScript('uso') }],
					unstableN: true
				})
			),
			await seed(
				db,
				word('sayinsangda', { cyrillic: ['Сайншанд'], names: ['soum'], within: { soum: [aimag] } })
			),
			await seed(
				db,
				word('mongγul', {
					roman: 'mongγul ulus',
					bichig: toScript('mongγul ulus'),
					cyrillic: ['Монгол Улс'],
					names: ['country'],
					code: 'MN',
					short: ['МУ'],
					en: 'Mongolia'
				})
			),
			await seed(
				db,
				word('čečeg', {
					cyrillic: ['Цэцэг'],
					names: ['person'],
					en: 'Tsetseg',
					origin: ['mn'],
					bearers: 12
				})
			),
			aimag
		];
		for (const locale of LOCALES) {
			for (const id of ids) {
				const params = { id: String(id) };
				const data = await view(`/admin/entry/${id}`, entryLoad, { user: as(ED), params, locale });
				const { body } = renderIn(locale, Entry, { data, form: null } as never, {
					path: `/admin/entry/${id}`
				});
				const fields = { ...posted(body, '?/edit'), reason: 'r' };
				const { form } = readWordPost(formData(fields), { suggested: false });
				// A misspelling posts its script alone, and the entry's romanization of it is kept.
				const { misspellings, ...start } = (data as EntryData).start;
				expect(form, `${locale} ${id}`).toMatchObject(start);
				expect(form.misspellings.map((s) => s.bichig)).toEqual(misspellings.map((s) => s.bichig));
				expect(await act(id, 'edit', as(ED), fields), `${locale} ${id}`).toMatchObject({
					kind: 'fail',
					data: { errors: { form: 'unchanged' } }
				});
			}
		}
	});

	it('files a change to what another confirmed for a second editor, unless the owner makes it', async () => {
		const id = await seed(db, word('aγula', { status: 'checked', reviews: [review()] }));
		const other = await seed(db, word('aγulan'));
		expect((await load(id, as(ED))).entry.needsSecond).toBe(true);
		const { needsSecond, mine } = (await load(id, as(OWNER))).entry;
		expect([needsSecond, mine]).toEqual([false, true]);
		expect(
			await act(id, 'reject', as(ED), { reason: 'r', version: '1', replacedBy: 'two' })
		).toMatchObject({
			kind: 'fail',
			status: 400,
			data: { code: 'invalid' }
		});
		const r = await act(id, 'reject', as(ED), {
			reason: 'r',
			version: '1',
			replacedBy: String(other)
		});
		expect((r as { location: string }).location).toMatch(
			new RegExp(`^/admin/entry/${id}\\?done=pending&s=\\d+$`)
		);
		const d = await load(id, as(EVE));
		expect(d.entry.word.status).toBe('checked');
		expect(d.entry.waiting.map((w) => w.by)).toEqual([ED]);
		expect(await act(id, 'confirm', as(REV), { version: '1' })).toEqual({
			kind: 'error',
			status: 403
		});
	});
});

describe('the pages, in each language', () => {
	const pageOf = async (
		locale: Locale,
		path: string,
		load: (e: never) => unknown,
		params = {},
		user = as(ED)
	) => view(path, load, { user, params, locale });

	const check = (locale: Locale, body: string, words: string[]) => {
		expect(body).not.toMatch(RAW_INVISIBLE);
		if (locale === 'mn-Mong') {
			expect(body).toMatch(/[ᠠ-ᡂ]/);
			expect(body).toContain('class="vh"');
		}
		for (const w of words) expect(body).toContain(w);
	};

	beforeEach(async () => {
		await seed(db, word('aγula', { cyrillic: ['уул', 'уулын'] }));
		await editEntry(
			db,
			as(EVE),
			1,
			{
				proposal: proposal('aγula', { pos: ['noun'], cyrillic: ['уул', 'уулын'] }),
				confirm: true,
				reason: 'r',
				version: 1
			},
			at('2026-11-27T10:00:00.000Z')
		);
	});

	it('render the layout, the overview and the people', async () => {
		for (const locale of LOCALES) {
			const say = (s: string, mn: string, en: string) =>
				locale === 'en' ? en : locale === 'mn-MN' ? mn : s;
			const layout = renderIn(
				locale,
				Layout,
				{
					data: await pageOf(locale, '/admin', () => ({})),
					children: snippet('<p>inside</p>')
				} as never,
				{ path: '/admin', routeId: '/admin' }
			);
			check(locale, layout.body, ['inside', say('Тойм', 'Тойм', 'Overview')]);
			const unfresh = renderIn(
				locale,
				Layout,
				{
					data: await pageOf(locale, '/admin', () => ({}), {}, as(ED, { passkeyFresh: false })),
					children: snippet('')
				} as never,
				{ path: '/admin' }
			);
			expect(unfresh.body).toContain('passkey=1');

			const o = renderIn(
				locale,
				Overview,
				{ data: await pageOf(locale, '/admin', overviewLoad) } as never,
				{ path: '/admin' }
			);
			check(locale, o.body, [say('Хүмүүс', 'Хүмүүс', 'People')]);

			const p = renderIn(
				locale,
				People,
				{ data: await pageOf(locale, '/admin/people', peopleLoad) } as never,
				{ path: '/admin/people' }
			);
			check(locale, p.body, ['/admin/people/5', 'method="GET"']);
		}
	});

	it('render a person, with the confirmation of a step and its required reason', async () => {
		for (const locale of LOCALES) {
			const data = await pageOf(locale, '/admin/people/5?do=block', personLoad, { n: '5' });
			const { body } = renderIn(locale, Person, { data, form: null } as never, {
				path: '/admin/people/5'
			});
			check(locale, body, ['method="POST"', '?do=block&amp;/block', 'name="reason"', 'required']);
			const failed = renderIn(
				locale,
				Person,
				{
					data,
					form: {
						form: 'block',
						code: 'invalid',
						problems: ['reason is required'],
						values: { reason: 'typed' }
					}
				} as never,
				{ path: '/admin/people/5' }
			);
			check(locale, failed.body, ['typed', 'role="alert"']);
		}
	});

	it('open the confirmation of every step offered, with its form where it stands', async () => {
		await db
			.prepare(
				"INSERT INTO passkeys (id, user_id, public_key, counter, created_at) VALUES ('p5', 5, 'k', 0, '')"
			)
			.run();
		const opened = async (user: SessionUser, n: number) => {
			const path = `/admin/people/${n}`;
			const params = { n: String(n) };
			const steps: string[] = [];
			for (const step of STEPS) {
				const data = await pageOf('en', `${path}?do=${step}`, personLoad, params, user);
				const { body } = renderIn('en', Person, { data, form: null } as never, { path });
				const offered = (data as PersonData).step === step;
				expect(body.includes(`action="?do=${step}&amp;/${step}"`), step).toBe(offered);
				if (offered) steps.push(step);
			}
			return steps;
		};
		expect(await opened(as(OWNER), CARA)).toEqual([
			'promote',
			'block',
			'setRole',
			'clearPasskeys',
			'verify'
		]);
		await db
			.prepare("UPDATE users SET verified = '{}', blocked_at = '2026-11-28' WHERE id = ?")
			.bind(CARA)
			.run();
		expect(await opened(as(OWNER), CARA)).toEqual([
			'unblock',
			'setRole',
			'clearPasskeys',
			'unverify'
		]);
		await demote(db, as(ED), EVE, { to: 'reviewer', reason: 'quiet' });
		expect(await opened(as(OWNER), EVE)).toEqual(expect.arrayContaining(['agree', 'cancel']));
	});

	it('render the rollback’s dry run with its seal, and the entry’s forms', async () => {
		for (const locale of LOCALES) {
			const data = await pageOf(
				locale,
				`/admin/rollback?of=${EVE}&from=2026-11-27T08:00&to=2026-11-28T08:00`,
				rollbackLoad
			);
			const { body } = renderIn(locale, Rollback, { data, form: null } as never, {
				path: '/admin/rollback'
			});
			check(locale, body, ['name="seal"', '/w/1', 'name="reason"']);

			const e = await pageOf(locale, '/admin/entry/1', entryLoad, { id: '1' });
			const entry = renderIn(locale, Entry, { data: e, form: null } as never, {
				path: '/admin/entry/1'
			});
			check(locale, entry.body, ['?/edit', '?/reject', '/w/1/split', 'name="version"']);
		}
	});
});
