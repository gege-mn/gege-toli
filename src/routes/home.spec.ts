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
	counts: Record<'words' | 'ruled' | 'proposed' | 'unreviewed', number>;
	recent: { event: number; at: string; type: string; entry: EntrySummary }[];
	ruled: { entry: EntrySummary; date: string }[];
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
	it('counts the words, rejected entries left out, and how far they are reviewed', async () => {
		const { data } = await call();
		expect(data.counts).toEqual({ words: 5, ruled: 3, proposed: 2, unreviewed: 0 });
		expect(data.counts.words).toBe(
			data.counts.ruled + data.counts.proposed + data.counts.unreviewed
		);
	});

	it('lists the words ruled last, newest ruling first, with the day of each', async () => {
		const { data } = await call();
		expect(data.ruled.length).toBe(3);
		expect(data.ruled.every((r) => r.entry.status === 'ruled')).toBe(true);
		const days = data.ruled.map((r) => r.date);
		expect(days.every((d) => /^\d{4}-\d\d-\d\d$/.test(d))).toBe(true);
		expect([...days].sort().reverse()).toEqual(days);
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
			expect(body, locale).toContain(`<form class="search`);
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

	it('shows the counts in Latin digits grouped by commas, in every language', async () => {
		const { data } = await call();
		const counted = { ...data, counts: { ...data.counts, words: 53599, unreviewed: 12021 } };
		expect(render('en', counted).body).toContain('53,599 words');
		expect(render('en', counted).body).toContain('>12,021<');
		expect(render('mn-MN', counted).body).toContain(`${formatNumber(53599)} үг`);
		expect(render('mn-Mong', counted).body).toContain(formatNumber(53599));
		expect(render('en', counted).body).toContain('Ruled');
		expect(render('en', counted).body).not.toContain('Rejected');
	});

	it('shows the words ruled last, each with its day, never an empty list', async () => {
		const { data } = await call();
		const en = render('en', data).body;
		expect(en).toContain('Recently ruled');
		for (const r of data.ruled) expect(en).toContain(`href="/en/w/${r.entry.id}"`);
		expect(en).toMatch(/<time[^>]*datetime="\d{4}-\d\d-\d\d"/);
		expect(en).not.toContain('No changes yet');
		expect(render('mn-MN', data).body).toContain('Сүүлд шийдсэн үг');
	});

	it('lists the latest changes once there are any, with what was done and when', async () => {
		expect(render('en', (await call()).data).body).not.toContain('Recent changes');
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
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Сүүлд шийдсэн үг</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">5 үг</span>');
		// The bichig site is bichig: no Cyrillic sentence stands beside it.
		expect(body).not.toContain('class="gloss');
		expect(body).not.toContain('upright-number');
		const words = [...body.matchAll(/<span class="mongol text[^"]*"([^>]*)>/g)];
		expect(words.length).toBeGreaterThan(8);
		for (const [span, rest] of words) expect(rest, span).toContain('aria-hidden="true"');
	});

	it('writes every number and day in Latin digits on the bichig site, and keeps its headings in order', async () => {
		await edit();
		const { data } = await call();
		const counted = { ...data, counts: { ...data.counts, unreviewed: 53643 } };
		const { body } = render('mn-Mong', counted);
		expect(body).toContain(`>${formatNumber(53643)}</span>`);
		expect(body).toMatch(/<time[^>]*>\s*<span class="figure[^"]*">\d{4}\.\d\d\.\d\d<\/span>/);
		expect(body).not.toMatch(/[\u1810-\u1819]/);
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
