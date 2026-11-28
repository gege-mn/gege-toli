import { isHttpError } from '@sveltejs/kit';
import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { freshDb } from '#lib/server/test/db.ts';
import { seedPeople } from '#lib/server/test/people.ts';
import { renderIn } from '#lib/testing/render.ts';
import { scriptHtml } from '#lib/ui/html.ts';
import { load as listLoad } from '../../routes/contributors/+page.server.ts';
import Contributors from '../../routes/contributors/+page.svelte';
import { load as profileLoad } from '../../routes/u/[n]/+page.server.ts';
import Profile from '../../routes/u/[n]/+page.svelte';
import { pageEvent, props } from '#lib/server/test/page.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;
type Locale = (typeof LOCALES)[number];

async function status(promise: Promise<unknown>): Promise<number | 'ok'> {
	try {
		await promise;
		return 'ok';
	} catch (e) {
		if (isHttpError(e)) return e.status;
		throw e;
	}
}

async function list(locale: Locale, query = '') {
	const { event, headers } = pageEvent(`/contributors${query}`, { locale, db });
	const data = await listLoad(event);
	return {
		data,
		headers,
		...renderIn(locale, Contributors, props(data), { path: '/contributors' })
	};
}

async function profile(locale: Locale, n: string, query = '') {
	const { event, headers } = pageEvent(`/u/${n}${query}`, { locale, db, params: { n } });
	const data = await profileLoad(event);
	return { data, headers, ...renderIn(locale, Profile, props(data), { path: `/u/${n}` }) };
}

describe('/contributors', () => {
	it('lists everyone who has done something, most first, with their counts', async () => {
		const { data, body, headers } = await list('en');
		expect(data.items.map((p) => p.id)).toEqual([1, 3, 2, 5]);
		expect(data.items.map((p) => [p.accepted, p.reviews])).toEqual([
			[0, 3],
			[1, 1],
			[1, 0],
			[0, 0]
		]);
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);
		expect(body).toContain('href="/en/u/1"');
		expect(body).toContain('Batmend Ganbaatar');
		expect(body).toContain('Дорж Бат');
		expect(body).toContain('№ 2');
		expect(body).toContain('Reviewer');
		// 4 has done nothing.
		expect(body).not.toContain('/u/4');
	});

	it('names each person in the page’s script, in every language', async () => {
		const mn = (await list('mn-MN')).body;
		expect(mn).toContain('Батмэнд Ганбаатар');
		expect(mn).toContain('href="/mn/u/3"');
		const v = await list('mn-Mong');
		expect(v.body).toContain(`${toScript('dorji')} ${toScript('bat')}`);
		expect(v.body).toContain('<span class="vh" lang="mn-Cyrl">Дорж Бат</span>');
		expect(v.body).toContain(scriptHtml(m.info_peopleTitle({}, { locale: 'mn-Mong' })));
		expect(v.body).toContain('href="/u/5"');
		for (const locale of LOCALES) {
			const { body, head } = await list(locale);
			expect(body + head, locale).not.toMatch(RAW_INVISIBLE);
		}
	});

	it('pages, and has no page past the last', async () => {
		expect(await status(list('en', '?page=1'))).toBe('ok');
		expect(await status(list('en', '?page=2'))).toBe(404);
		expect(await status(list('en', '?page=x'))).toBe(404);
	});
});

describe('/u/[n]', () => {
	it('shows contributor 1 by name in every script, with role, joined day and work', async () => {
		const { data, body, head, headers } = await profile('en', '1');
		expect(data.profile.id).toBe(1);
		expect(data.profile.role).toBe('owner');
		expect(data.tally).toEqual({ accepted: 0, reviews: 3, changes: 4 });
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);

		expect(body).toContain('Batmend Ganbaatar</span></span></h1>');
		expect(body).toContain('Батмэнд Ганбаатар');
		expect(body).toContain('Owner');
		expect(body).toMatch(/Joined [A-Z][a-z]{2} \d{1,2}, \d{4}/);
		// The entries reviewed, linked.
		for (const id of [45279, 45709, 46144]) expect(body).toContain(`href="/en/w/${id}"`);
		// What was done: two accepts, a role given to 3, an edit.
		expect(body).toContain('Suggestion accepted');
		expect(body).toContain('href="/en/suggestions/1"');
		expect(body).toContain('href="/en/u/3"');
		expect(body).toMatch(/class="what[^"]*">(<!--[^>]*-->)?\s*Edited\b/);
		expect(head).toContain('<title>Batmend Ganbaatar · Gege Toli</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/u/1"/>');
	});

	it('shows contributor 1 in Cyrillic and in bichig', async () => {
		const mn = await profile('mn-MN', '1');
		expect(mn.body).toContain('Батмэнд Ганбаатар</span></span></h1>');
		expect(mn.body).toContain('Batmend Ganbaatar');
		expect(mn.head).toContain('<title>Батмэнд Ганбаатар · Гэгэ толь</title>');

		const v = await profile('mn-Mong', '1');
		expect(v.body).toContain('class="profile v');
		expect(v.body).toMatch(/<h1[^>]*>.*lang="mn-Mong"/s);
		expect(v.body).toContain('<span class="vh" lang="mn-Cyrl">Батмэнд Ганбаатар</span>');
		expect(v.body).toContain('href="/w/45279"');
		expect(v.body + v.head).not.toMatch(RAW_INVISIBLE);
		// Search engines read the Cyrillic.
		expect(v.head).toContain('<title>Батмэнд Ганбаатар · Гэгэ толь</title>');
	});

	it('shows a reviewer’s history of roles', async () => {
		const { data, body } = await profile('en', '3');
		expect(data.roles).toHaveLength(1);
		expect(data.roles[0]).toMatchObject({ from: 'contributor', to: 'reviewer' });
		expect(body).toContain('Role history');
		expect(body).toContain('href="/en/u/1"');
		expect(body).toContain('href="/en/w/24818"');
	});

	it('shows someone shown by number by their number and their work alone', async () => {
		for (const locale of LOCALES) {
			const { data, body, head } = await profile(locale, '2');
			expect(data.profile).toEqual({ id: 2, name: null });
			expect(data.roles).toEqual([]);
			expect(body, locale).toContain('№ 2');
			expect(body, locale).not.toMatch(/Joined|Бүртгүүлсэн/);
			expect(body, locale).not.toContain('Contributor</');
			expect(body + head, locale).not.toMatch(RAW_INVISIBLE);
		}
		const en = await profile('en', '2');
		expect(en.body).toContain('Suggestion made');
		expect(en.body).toContain('href="/en/suggestions/3"');
		expect(en.head).toContain('<title>Contributor № 2 · Gege Toli</title>');
		expect((await profile('mn-Mong', '2')).head).toContain(
			'<title>Оролцогч № 2 · Гэгэ толь</title>'
		);
	});

	it('names someone who gave only a bichig name in it, read out in romanization', async () => {
		const { body, head } = await profile('en', '5');
		expect(body).toContain(`${toScript('bolad')} ${toScript('dorji')}`);
		expect(head).toContain('<title>bolad dorǰi · Gege Toli</title>');
	});

	it('is not found for someone unknown, or for a page past the last', async () => {
		expect(await status(profile('en', '99'))).toBe(404);
		expect(await status(profile('en', '0'))).toBe(404);
		expect(await status(profile('en', 'abc'))).toBe(404);
		expect(await status(profile('en', '1', '?page=9'))).toBe(404);
		expect(await status(profile('en', '1', '?reviewed=2'))).toBe(404);
		expect(await status(profile('en', '4'))).toBe('ok');
	});

	it('says so once when someone has not reviewed or changed anything', async () => {
		const { body } = await profile('en', '4');
		expect(body).toContain(m.info_noWork({}, { locale: 'en' }));
		expect(body).not.toContain(m.info_noReviews({}, { locale: 'en' }));
		expect(body).not.toContain('class="tally');
	});

	it('shows only what someone has done, never a count of nothing beside their work', async () => {
		const { body } = await profile('en', '1');
		expect(body).not.toContain(m.info_noWork({}, { locale: 'en' }));
		expect(body).toContain('Reviewed entries');
		expect(body).not.toContain('Accepted suggestions');
		expect(body).not.toMatch(/№ 1\b/);
	});

	it('shows the days someone reviewed on, counted', async () => {
		const { data, body } = await profile('en', '1');
		expect(data.days.reduce((n, d) => n + d.count, 0)).toBe(3);
		expect(body).toMatch(/Reviewed \d+ entr(y|ies)/);
		expect(body).not.toMatch(/Reviewed 1 entries/);
		const mn = (await profile('mn-MN', '1')).body;
		expect(mn).toMatch(/\d үг хянасан/);
	});
});
