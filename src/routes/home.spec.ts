import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Locale } from '#lib/paraglide/runtime.js';
import { insertRows } from '#lib/server/db.ts';
import type { PartCounts } from '#lib/server/lists.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putDefinitions, putWords, realWords } from '#lib/server/test/words.ts';
import { PARTS } from '#lib/shell/nav.ts';
import { renderIn, skippedHeading, strayInvisibles } from '#lib/testing/render.ts';
import { load } from './+page.server.ts';
import HomePage from './+page.svelte';
import * as layout from './+layout.server.ts';

const LANGUAGES = [
	['mn-Mong', ''],
	['mn-MN', '/mn'],
	['en', '/en']
] as const;
const MEANINGS = ['хана, унь, тоонотой сууц', 'айл, өрх', 'хавтага, уут', 'дөрөв дэх утга'];

/** The few real words here have no names among them. */
const PART_COUNTS = {
	names: 100767,
	pair: 5120,
	idiom: 250,
	proverb: 1,
	abbreviations: 121
} satisfies PartCounts;

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, realWords([3230, 4786, 18615, 31911, 31913, 31916, 26027]));
	await putDefinitions(db, [
		{ n: 1, cyrillic: ['гэр'], words: [26027], senses: MEANINGS.map((text) => ({ text })) }
	]);
	await db.batch(insertRows(db, 'day_words', ['n', 'word_id'], [[0, 26027]]));
});
afterAll(() => dispose());

type Event = Parameters<typeof load>[0];
type Data = Exclude<Awaited<ReturnType<typeof load>>, void>;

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

const render = (locale: Locale, data: Data) =>
	renderIn(locale, HomePage, { data: { ...data, user: null }, params: {}, form: null } as never, {
		path: '/',
		routeId: '/'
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

describe('the home page', () => {
	it('is open at the word of the day, with the start of what it means', async () => {
		const { data } = await call();
		for (const [locale, prefix] of LANGUAGES) {
			const { body } = render(locale, data);
			expect(body, locale).toMatch(/<h2 id="headword"[^>]*>\s*гэр\s*<\/h2>/);
			expect(body, locale).toContain(locale === 'en' ? 'Word of the day' : 'Өнөөдрийн үг');
			expect(body, locale).toContain(`href="${prefix}/w/26027"`);
			for (const text of MEANINGS.slice(0, 3)) expect(body, locale).toContain(text);
			expect(body, locale).not.toContain(MEANINGS[3]);
			expect(strayInvisibles(body), locale).toEqual([]);
			expect(skippedHeading(body), locale).toBeNull();
		}
	});

	it('stands the word on its shelf, where the keyboard stops once, at that word', async () => {
		const { body } = render('en', (await call()).data);
		const shelf = body.slice(body.indexOf('aria-label="Neighbouring words"'));
		expect(shelf.match(/tabindex="0"/g)).toHaveLength(1);
		expect(shelf).toMatch(/data-id="26027"\s+tabindex="0"\s+aria-current="page"/);
		// A rejected spelling stands on no shelf.
		expect(shelf).toContain('href="/en/w/31913"');
		expect(shelf).not.toContain('href="/en/w/31911"');
	});

	it('leads to every part of the dictionary, each with how many it has', async () => {
		const { data } = await call();
		const counted = { ...data, parts: PART_COUNTS };
		for (const [locale, prefix] of LANGUAGES) {
			const { body } = render(locale, counted);
			for (const { path } of PARTS) expect(body, locale).toContain(`href="${prefix}${path}"`);
			expect(body, locale).toContain('>100,767</span>');
			expect(body, locale).not.toMatch(/[\u1810-\u1819]/);
		}
	});

	it('has the parts alone while there is no word of the day', async () => {
		const { body } = render('en', {
			...(await call()).data,
			parts: PART_COUNTS,
			today: null
		});
		expect(body).toContain('href="/en/names"');
		expect(body).not.toContain('Word of the day');
		expect(body).not.toContain('Neighbouring words');
	});

	it('says what the site is, in its title, heading and structured data', async () => {
		const { data } = await call();
		const en = render('en', data);
		expect(en.body).toMatch(/<h1[^>]*>The open dictionary of Mongol bichig<\/h1>/);
		expect(en.head).toContain('<title>Gege Toli: the open dictionary of Mongol bichig</title>');
		expect(en.head).toContain('"@type":"WebSite"');
		expect(en.head).toContain('"urlTemplate":"https://toli.gege.mn/en/search?q={q}"');
		expect(en.head).toContain('<link rel="canonical" href="https://toli.gege.mn/en"');
		const v = render('mn-Mong', data);
		expect(v.body).toMatch(/<h1[^>]*>Монгол бичгийн нээлттэй толь<\/h1>/);
		expect(v.head).toContain('"inLanguage":["mn-Mong","mn-Cyrl"]');
		expect(v.head).toContain('<link rel="canonical" href="https://toli.gege.mn/"');
	});

	it('hides every interface word of the bichig site behind its Cyrillic twin', async () => {
		const { body } = render('mn-Mong', { ...(await call()).data, parts: PART_COUNTS });
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Өнөөдрийн үг</span>');
		const words = [...body.matchAll(/<span class="mongol text[^"]*"([^>]*)>/g)];
		expect(words.length).toBeGreaterThan(6);
		for (const [span, rest] of words) expect(rest, span).toContain('aria-hidden="true"');
	});
});

describe('the root layout', () => {
	it('gives every page the site’s address from ORIGIN, and who is signed in', async () => {
		const data = await layout.load({
			locals: { user: null },
			platform: { env: { ORIGIN: 'http://localhost:4173/' } }
		} as never);
		expect(data).toEqual({ user: null, waiting: null, origin: 'http://localhost:4173' });
	});
});
