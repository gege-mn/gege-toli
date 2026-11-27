import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { SessionUser } from '#lib/session.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { seedPeople } from '#lib/server/test/people.ts';
import { answer } from '#lib/server/test/route.ts';
import { load as adminEntry } from './admin/entry/[id]/+page.server.ts';
import { load as adminPerson } from './admin/people/[n]/+page.server.ts';
import { load as contributors } from './contributors/+page.server.ts';
import { load as logEvent } from './log/[n]/+page.server.ts';
import { load as spelling } from './s/[spelling]/+page.server.ts';
import { GET as sitemap } from './sitemap.xml/+server.ts';
import { load as suggestion } from './suggestions/[n]/+page.server.ts';
import { load as profile } from './u/[n]/+page.server.ts';
import { load as entry } from './w/[id]/+page.server.ts';
import { load as history } from './w/[id]/history/+page.server.ts';
import { load as split } from './w/[id]/split/+page.server.ts';
import { load as suggest } from './w/[id]/suggest/+page.server.ts';

// Every address that takes a number answers 404 for anything that is not one it has, signed in
// as the owner so that no guard answers first.

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

const OWNER: SessionUser = {
	id: 1,
	role: 'owner',
	name: null,
	display: 'named',
	ready: true,
	passkeyFresh: true
};

const NONSENSE = ['abc', '0', '-1', '01', '1.5', '1e3', ' 1', '0x1', '99999999', '9'.repeat(20)];

type Load = (event: never) => unknown;
const ROUTES: [string, string, Load][] = [
	['/w/[id]', 'id', entry],
	['/w/[id]/history', 'id', history],
	['/w/[id]/suggest', 'id', suggest],
	['/w/[id]/split', 'id', split],
	['/log/[n]', 'n', logEvent],
	['/u/[n]', 'n', profile],
	['/suggestions/[n]', 'n', suggestion],
	['/admin/entry/[id]', 'id', adminEntry],
	['/admin/people/[n]', 'n', adminPerson]
];

const call = (load: Load, path: string, params: Record<string, string> = {}) =>
	answer(() => load(pageEvent(path, { db, params, user: OWNER }).event));

describe('nonsense in an address', () => {
	it.each(ROUTES)('%s is not found for anything but a number it has', async (route, key, load) => {
		for (const value of NONSENSE) {
			const path = route.replace(`[${key}]`, encodeURIComponent(value));
			expect(await call(load, path, { [key]: value }), `${route} ${value}`).toEqual({
				kind: 'error',
				status: 404
			});
		}
	});

	it('is not found for a page that is not a number, or past the last', async () => {
		for (const query of ['?page=x', '?page=0', '?page=1.5', '?page=99999', '?reviewed=x']) {
			expect(await call(profile, `/u/1${query}`, { n: '1' }), query).toEqual({
				kind: 'error',
				status: 404
			});
		}
		for (const query of ['?page=x', '?page=0', '?page=-1', '?page=99999']) {
			expect(await call(contributors, `/contributors${query}`), query).toEqual({
				kind: 'error',
				status: 404
			});
		}
		for (const query of ['?page=x', '?page=0', '?page=99999']) {
			const r = await answer(() => sitemap(pageEvent(`/sitemap.xml${query}`, { db }).event));
			const status = r.kind === 'data' ? (r.data as unknown as Response).status : r.status;
			expect(status, query).toBe(404);
		}
	});

	it('is not found for a spelling no entry has, however it is written', async () => {
		for (const value of ['abc', '\u0000', '%', '�', ' ', '-1', 'x'.repeat(500)]) {
			expect(await call(spelling, `/s/${encodeURIComponent(value)}`, { spelling: value })).toEqual({
				kind: 'error',
				status: 404
			});
		}
	});
});
