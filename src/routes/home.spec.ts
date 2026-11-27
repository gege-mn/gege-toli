import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Locale } from '#lib/paraglide/runtime.js';
import { changeEntry } from '#lib/server/entries.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putWords, realWords } from '#lib/server/test/words.ts';
import { renderIn, skippedHeading, strayInvisibles } from '#lib/testing/render.ts';
import type { EntrySummary } from '#lib/ui/entry.ts';
import { formatNumber } from '#lib/ui/format.ts';
import { load } from './+page.server';
import HomePage from './+page.svelte';
import * as layout from './+layout.server.ts';

const words = realWords([3230, 4786, 18615, 31911, 31913, 31916, 26027]);

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(
		['events', 'words', 'search_keys', 'search_text', 'users'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
	await db.prepare("INSERT INTO users (id, role, created_at) VALUES (1, 'owner', 'now')").run();
	await putWords(db, words);
});

type Event = Parameters<typeof load>[0];
type Data = {
	counts: Record<'total' | 'ruled' | 'proposed' | 'unreviewed' | 'rejected', number>;
	recent: { event: number; at: string; type: string; entry: EntrySummary }[];
};

async function call(signedIn = false) {
	const headers: Record<string, string> = {};
	const event = {
		url: new URL('https://toli.gege.mn/'),
		params: {},
		locals: { user: signedIn ? { id: 2 } : null },
		platform: { env: { DB: db, ORIGIN: 'https://toli.gege.mn' } },
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	} as unknown as Event;
	return { data: (await load(event)) as Data, headers };
}

const edit = async () => {
	const ger = words.find((w) => w.id === 26027);
	if (!ger) throw new Error('гэр is missing');
	await changeEntry(db, {
		type: 'word.edit',
		actor: 1,
		id: 26027,
		doc: { ...ger, status: 'unreviewed' },
		reason: 'test'
	});
};

const render = (locale: Locale, data: Data) =>
	renderIn(locale, HomePage, { data: { ...data, user: null }, params: {}, form: null } as never, {
		path: '/',
		routeId: '/'
	});

describe('the home page load', () => {
	it('counts the entries by status', async () => {
		const { data } = await call();
		expect(data.counts).toEqual({ total: 7, ruled: 3, proposed: 2, unreviewed: 0, rejected: 2 });
	});

	it('lists the latest changes to entries, newest first, and no imports', async () => {
		expect((await call()).data.recent).toEqual([]);
		await edit();
		const { data } = await call();
		expect(data.recent).toHaveLength(1);
		expect(data.recent[0]).toMatchObject({
			type: 'word.edit',
			entry: { id: 26027, cyrillic: ['гэр'], roman: 'ger', status: 'unreviewed' }
		});
		expect(Object.keys(data.recent[0].entry).sort()).toEqual(
			['bichig', 'cyrillic', 'id', 'roman', 'status'].sort()
		);
		expect(data.counts.unreviewed).toBe(1);
	});

	it('lets the browser keep the page for those not signed in, and a signed-in copy only for them', async () => {
		expect((await call()).headers).toEqual({
			'cache-control': 'public, max-age=60, stale-while-revalidate=600',
			vary: 'cookie'
		});
		expect((await call(true)).headers).toEqual({
			'cache-control': 'private, no-cache',
			vary: 'cookie'
		});
	});
});

describe('the home page', () => {
	it('is the search: a field that sends its query to the search page, and words to try', async () => {
		const { data } = await call();
		for (const [locale, prefix] of [
			['mn-Mong', ''],
			['mn-MN', '/mn'],
			['en', '/en']
		] as const) {
			const { body } = render(locale, data);
			expect(body, locale).toContain(`<form class="search lg`);
			expect(body, locale).toContain(`action="${prefix}/search"`);
			expect(body, locale).toContain('role="search"');
			expect(body, locale).toContain('name="q"');
			// Without JavaScript the field is a plain field; the combobox comes with it.
			expect(body, locale).not.toContain('role="combobox"');
			expect(body, locale).toContain(`href="${prefix}/search?q=${encodeURIComponent('гэр')}"`);
			expect(body, locale).toContain(`href="${prefix}/suggestions"`);
			expect(body, locale).toContain(`href="${prefix}/download"`);
			expect(body, locale).toContain(`href="${prefix}/about"`);
			expect(body, locale).toContain(`href="${prefix}/changes"`);
			expect(strayInvisibles(body), locale).toEqual([]);
		}
	});

	it('opens on the site name and what it is, with its title and structured data', async () => {
		const { data } = await call();
		const en = render('en', data);
		expect(en.body).toContain('<h1 id="home-title"');
		expect(en.body).toContain('Gege Toli');
		expect(en.body).toContain('The open dictionary of Mongol bichig');
		expect(en.head).toContain('<title>Gege Toli: the open dictionary of Mongol bichig</title>');
		expect(en.head).toContain('"@type":"WebSite"');
		expect(en.head).toContain('"urlTemplate":"https://toli.gege.mn/en/search?q={q}"');
		expect(en.head).toContain('<link rel="canonical" href="https://toli.gege.mn/en"');
		const v = render('mn-Mong', data);
		expect(v.body).toContain('Монгол бичгийн нээлттэй толь');
		expect(v.head).toContain('"inLanguage":["mn-Mong","mn-Cyrl"]');
		expect(v.head).toContain('<link rel="canonical" href="https://toli.gege.mn/"');
	});

	it('shows the counts in each language’s digits', async () => {
		const { data } = await call();
		const counted = { ...data, counts: { ...data.counts, total: 53643, unreviewed: 12021 } };
		expect(render('en', counted).body).toContain('>53,643<');
		expect(render('en', counted).body).toContain('>12,021<');
		expect(render('mn-MN', counted).body).toContain(`>${formatNumber(53643, 'mn-MN')}<`);
		expect(render('mn-Mong', counted).body).toContain(`>${formatNumber(53643, 'mn-Mong')}<`);
		expect(render('en', counted).body).toContain('Ruled');
	});

	it('lists the latest changes, with what was done and when, or says there are none', async () => {
		expect(render('en', (await call()).data).body).toContain('No changes yet.');
		await edit();
		const { data } = await call();
		const en = render('en', data).body;
		expect(en).toContain('href="/en/w/26027"');
		expect(en).toContain('Edited');
		expect(en).toMatch(/<time[^>]*datetime="\d{4}-\d\d-\d\dT/);
		expect(render('mn-MN', data).body).toContain('Зассан');
	});

	it('stands in columns on the bichig site, every interface word with its Cyrillic twin', async () => {
		const { body } = render('mn-Mong', (await call()).data);
		expect(body).toContain('class="home v');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Толинд</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Сүүлийн өөрчлөлт</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Нийт үг</span>');
		expect(body).toContain('upright-number');
		const words = [...body.matchAll(/<span class="mongol text[^"]*"([^>]*)>/g)];
		expect(words.length).toBeGreaterThan(8);
		for (const [span, rest] of words) expect(rest, span).toContain('aria-hidden="true"');
	});

	it('reads every number and day in Cyrillic on the bichig site, and keeps its headings in order', async () => {
		await edit();
		const { data } = await call();
		const counted = { ...data, counts: { ...data.counts, total: 53643 } };
		const { body } = render('mn-Mong', counted);
		expect(body).toContain(
			`aria-hidden="true">${formatNumber(53643, 'mn-Mong')}</span><span class="vh" lang="mn-Cyrl">${formatNumber(53643, 'mn-MN')}</span>`
		);
		expect(body).toMatch(
			/<time[^>]*><span[^>]*aria-hidden="true">[᠐-᠙·]+<\/span><span class="vh" lang="mn-Cyrl">\d{4}\.\d\d\.\d\d<\/span><\/time>/u
		);
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			expect(skippedHeading(render(locale, counted).body), locale).toBeNull();
		}
	});
});

describe('the root layout', () => {
	it('gives every page the site’s address from ORIGIN, and who is signed in', async () => {
		const data = await layout.load({
			locals: { user: null },
			platform: { env: { ORIGIN: 'http://localhost:4173/' } }
		} as never);
		expect(data).toEqual({ user: null, origin: 'http://localhost:4173' });
	});
});
