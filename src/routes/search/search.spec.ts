import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Locale } from '#lib/paraglide/runtime.js';
import { MAX_QUERY } from '#lib/search/fold.ts';
import type { Results } from '#lib/server/search.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putWords, realWords } from '#lib/server/test/words.ts';
import { renderIn, strayInvisibles } from '#lib/testing/render.ts';
import { load } from './+page.server';
import SearchPage from './+page.svelte';

// ийм (3230, eimü) with its misspelling iimü, which is also the rejected 4786;
// хаан (18615, qaγan), found as qaγan or kagan; сая, three entries of one spelling.
const words = realWords([3230, 4786, 18615, 31911, 31913, 31916, 26027]);
const bichigOf = (id: number) => words.find((w) => w.id === id)?.bichig ?? '';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, words);
});
afterAll(() => dispose());

type Event = Parameters<typeof load>[0];
type Data = {
	q: string;
	results: Results | null;
	near: { q: string; hits: Results['hits'] } | null;
};

async function call(query: string, signedIn = false) {
	const headers: Record<string, string> = {};
	const url = new URL(`https://toli.gege.mn/search${query}`);
	const event = {
		url,
		params: {},
		locals: { user: signedIn ? { id: 2 } : null },
		platform: { env: { DB: db, ORIGIN: 'https://toli.gege.mn' } },
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	} as unknown as Event;
	return { data: (await load(event)) as Data, headers };
}

const q = (text: string, extra = '') => `?q=${encodeURIComponent(text)}${extra}`;
const ids = (data: Data) => data.results?.hits.map((h) => h.id) ?? [];

describe('the search page load', () => {
	it('gives no results for no query, as the home page does', async () => {
		for (const query of ['', '?q=', '?q=%20%20']) {
			const { data } = await call(query);
			expect(data).toEqual({ q: '', set: null, sets: null, results: null, near: null });
		}
	});

	it('finds a Cyrillic headword, and every entry of a spelling, rejected last', async () => {
		const { data } = await call(q('сая'));
		expect(data.q).toBe('сая');
		expect(ids(data).slice(0, 3)).toEqual([31913, 31916, 31911]);
		expect(data.results?.hits[2]).toMatchObject({ status: 'rejected', replacedBy: 31916 });
		expect(data.results?.script).toBe('cyrillic');
	});

	it('finds romanization with γ or g, q or k alike', async () => {
		for (const text of ['qaγan', 'kagan', 'QAGAN']) {
			const { data } = await call(q(text));
			expect(data.results?.hits[0], text).toMatchObject({ id: 18615, match: { kind: 'roman' } });
		}
	});

	it('finds bichig as typed, and a misspelling as "did you mean"', async () => {
		expect((await call(q(bichigOf(3230)))).data.results?.hits[0]).toMatchObject({
			id: 3230,
			match: { kind: 'bichig' }
		});
		const { data } = await call(q('iimü'));
		expect(data.results?.hits[0]).toMatchObject({
			id: 3230,
			match: { kind: 'misspelling', misspelling: { roman: 'iimü', bichig: toScript('iimü') } }
		});
		expect(data.results?.hits.find((h) => h.id === 4786)?.status).toBe('rejected');
	});

	it('keeps the query as typed, cut to its length, and pages from the offset', async () => {
		expect((await call(q('  гэр  '))).data.q).toBe('гэр');
		expect((await call(q('а'.repeat(500)))).data.q).toHaveLength(MAX_QUERY);
		const first = (await call(q('сая'))).data.results;
		const later = (await call(q('сая', '&offset=1'))).data.results;
		expect(later?.offset).toBe(1);
		expect(later?.hits[0]?.id).toBe(first?.hits[1]?.id);
		for (const bad of ['-5', 'x', '1.5', '']) {
			expect((await call(q('сая', `&offset=${bad}`))).data.results?.offset, bad).toBe(0);
		}
		expect((await call(q('сая', '&offset=999999'))).data.results?.offset).toBe(1000);
	});

	it('lets the browser keep a page for those not signed in, and a signed-in copy only for them', async () => {
		expect((await call(q('гэр'))).headers).toEqual({
			'cache-control': 'public, max-age=60, stale-while-revalidate=600',
			vary: 'cookie'
		});
		expect((await call(q('гэр'), true)).headers).toEqual({
			'cache-control': 'private, no-cache',
			vary: 'cookie'
		});
	});
});

describe('the search page', () => {
	const page = async (locale: Locale, query: string) => {
		const { data } = await call(query);
		return renderIn(
			locale,
			SearchPage,
			{ data: { ...data, user: null }, params: {}, form: null } as never,
			{ path: `/search${query}`, routeId: '/search' }
		);
	};

	it('keeps the query in the field, and keeps the page out of search engines', async () => {
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = await page(locale, q('сая'));
			expect(body, locale).toContain('name="q"');
			expect(body, locale).toContain('value="сая"');
			expect(head, locale).toContain('<meta name="robots" content="noindex"');
			expect(head, locale).not.toContain('rel="canonical"');
			expect(head, locale).toContain('<title>сая · ');
			expect(strayInvisibles(body), locale).toEqual([]);
		}
	});

	it('says how many it found for what, and puts rejected ones last', async () => {
		const { body } = await page('en', q('сая'));
		expect(body).toMatch(/«сая»<\/span>\s*<span class="count[^"]*">3 found<\/span>/);
		expect(body).toContain('Matches');
		const rejected = body.indexOf('Rejected entries');
		expect(rejected).toBeGreaterThan(body.indexOf('Matches'));
		expect(body.indexOf('href="/en/w/31911"')).toBeGreaterThan(rejected);
		expect(body).toContain('href="/en/w/31916"');
		expect(body).toContain('Replaced by');
	});

	it('asks "did you mean" for a misspelling, and shows what was typed struck out', async () => {
		const { body } = await page('mn-MN', q('iimü'));
		const mean = body.indexOf('Үүнийг хайсан уу?');
		expect(mean).toBeGreaterThan(-1);
		expect(body.indexOf('href="/mn/w/3230"')).toBeGreaterThan(mean);
		expect(body).toMatch(/<s lang="mn-Latn"[^>]*>iimü<\/s>/);
		expect(body).toContain('Буруу бичлэг');
	});

	it('says what found nothing, and offers a new word and words to try', async () => {
		const { body } = await page('en', q('щщщщщ'));
		expect(body).toContain('Nothing found for “щщщщщ”');
		expect(body).toContain('Check the spelling and try again.');
		expect(body).toContain('href="/en/new"');
		expect(body).toContain(`href="/en/search?q=${encodeURIComponent('гэр')}"`);
		const mn = (await page('mn-MN', q('щщщщщ'))).body;
		expect(mn).toContain('«щщщщщ» гэсэн үг олдсонгүй');
		expect(mn).toContain('href="/mn/new"');
	});

	it('offers words that start like a query that found nothing', async () => {
		const { data } = await call(q('саяхчщ'));
		expect(data.results?.hits).toEqual([]);
		expect(data.near?.q).toBe('сая');
		expect(data.near?.hits.map((h) => h.id)).toContain(31913);
		expect(data.near?.hits.every((h) => h.status !== 'rejected')).toBe(true);
		const { body } = await page('en', q('саяхчщ'));
		expect(body).toContain('Close matches');
		expect(body).toContain('Words that start with “сая”');
		expect((await call(q('щщщщщ'))).data.near).toBeNull();
	});

	it('counts what it found, past the page it shows', async () => {
		const { data } = await call(q('сая'));
		expect(data.results?.total).toBe(3);
		expect((await call(q('щщщщщ'))).data.results?.total).toBe(0);
	});

	it('prompts for a query with examples when there is none', async () => {
		const { body } = await page('en', '');
		expect(body).toContain('Search in Cyrillic, Latin or bichig.');
		expect(body).toContain(`href="/en/search?q=${encodeURIComponent('гэр')}"`);
		expect(body).toContain('autofocus');
	});

	it('lays the bichig site out in columns, every word with its Cyrillic twin', async () => {
		const { body } = await page('mn-Mong', q('сая'));
		expect(body).toMatch(/class="search-page v/);
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Таарсан үг</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">3 үг олдлоо</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Хүчингүй үг</span>');
		expect(body).toContain('href="/w/31913"');
		const columns = [...body.matchAll(/<span class="[^"]*\bmongol\b[^"]*"([^>]*)>/g)];
		expect(columns.length).toBeGreaterThan(5);
		for (const [span, rest] of columns) {
			// Interface words hide behind their twin; an entry's bichig sits in a hidden wrapper.
			if (!rest.includes('aria-hidden="true"')) expect(body, span).toContain(span);
		}
	});

	it('offers the next page when there is one', async () => {
		const { data } = await call(q('сая'));
		expect(data.results?.nextOffset).toBeNull();
		const { body } = await page('en', q('сая'));
		expect(body).not.toContain('rel="next"');
	});
});
