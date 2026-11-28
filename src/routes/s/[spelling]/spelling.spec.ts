import { isHttpError, isRedirect } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Hit } from '#lib/server/search.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putWords, realWords } from '#lib/server/test/words.ts';
import { renderIn, strayInvisibles } from '#lib/testing/render.ts';
import ErrorPage from './+error.svelte';
import { load } from './+page.server';
import SpellingPage from './+page.svelte';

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
type Data = { spelling: string; hits: Hit[] };

async function call(spelling: string, prefix = '') {
	const headers: Record<string, string> = {};
	const event = {
		url: new URL(`https://toli.gege.mn${prefix}/s/${encodeURIComponent(spelling)}`),
		params: { spelling },
		locals: { user: null },
		platform: { env: { DB: db, ORIGIN: 'https://toli.gege.mn' } },
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	} as unknown as Event;
	try {
		return { data: (await load(event)) as Data, headers };
	} catch (thrown) {
		if (isRedirect(thrown)) return { redirect: thrown };
		if (isHttpError(thrown)) return { error: thrown };
		throw thrown;
	}
}

describe('/s/[spelling]', () => {
	it('sends a spelling of one entry to it, in the language it was asked in', async () => {
		for (const [spelling, id] of [
			['гэр', 26027],
			['ГЭР', 26027],
			['ger', 26027],
			['qaγan', 18615],
			['kagan', 18615],
			[bichigOf(3230), 3230]
		] as const) {
			const r = await call(spelling);
			expect(r.redirect, spelling).toMatchObject({ status: 307, location: `/w/${id}` });
		}
		expect((await call('гэр', '/en')).redirect?.location).toBe('/en/w/26027');
		expect((await call('гэр', '/mn')).redirect?.location).toBe('/mn/w/26027');
	});

	it('takes a misspelling to its word', async () => {
		expect((await call('eyimü')).redirect?.location).toBe('/w/3230');
	});

	it('asks which one when a spelling names several, rejected last', async () => {
		const r = await call('сая');
		expect(r.data?.spelling).toBe('сая');
		expect(r.data?.hits.map((h) => h.id)).toEqual([31913, 31916, 31911]);
		expect(r.headers).toEqual({
			'cache-control': 'public, max-age=60, stale-while-revalidate=600',
			vary: 'cookie'
		});
	});

	it('sends a spelling of a live entry and the rejected one it replaced to the live one', async () => {
		for (const spelling of ['ийм', 'iimü', bichigOf(4786)]) {
			expect((await call(spelling)).redirect, spelling).toMatchObject({
				status: 307,
				location: '/w/3230'
			});
		}
	});

	it('answers 404 for a spelling no entry has, loose or folded ones included', async () => {
		for (const spelling of ['щщщ', 'гэ', 'сайн', ' ', '%']) {
			expect((await call(spelling)).error?.status, spelling).toBe(404);
		}
	});

	it('lists the entries of a spelling in every language', async () => {
		const { data } = await call('сая');
		for (const [locale, prefix, count] of [
			['mn-Mong', '', 'Ингэж бичдэг 3 үг байна.'],
			['mn-MN', '/mn', 'Ингэж бичдэг 3 үг байна.'],
			['en', '/en', '3 words are spelled this way.']
		] as const) {
			const { head, body } = renderIn(
				locale,
				SpellingPage,
				{ data: { ...data, user: null }, params: { spelling: 'сая' }, form: null } as never,
				{ path: '/s/сая', routeId: '/s/[spelling]' }
			);
			// The spelling is the title, and how many words it names is said under it.
			expect(body, locale).toMatch(/<h1[^>]*>[^]*сая[^]*<\/h1>/);
			expect(body, locale).toContain(count);
			expect(body, locale).not.toMatch(/Аль үг вэ|Which one/);
			for (const id of [31913, 31916, 31911])
				expect(body, locale).toContain(`href="${prefix}/w/${id}"`);
			expect(head, locale).toContain('<meta name="robots" content="noindex"');
			expect(head, locale).toContain('<title>сая · ');
			expect(strayInvisibles(body), locale).toEqual([]);
			if (locale === 'mn-Mong') {
				// On the bichig site the title is the script, read out as what was typed.
				expect(body).toMatch(
					/<h1[^>]*><span class="forms[^]*<span class="vh" lang="mn-Cyrl">сая<\/span><\/h1>/
				);
				// The ways its words are written, not the one rejected.
				const forms = body.match(/<span class="forms[^]*?<\/span><\/span>/)?.[0] ?? '';
				expect(forms.match(/class="mongol bichig/g)?.length).toBe(2);
			}
		}
	});

	it('offers search and a new word for a spelling no entry has', () => {
		for (const [locale, prefix, title] of [
			['mn-Mong', '', 'Ийм бичлэгтэй үг алга'],
			['mn-MN', '/mn', 'Ийм бичлэгтэй үг алга'],
			['en', '/en', 'No entry is spelled this way']
		] as const) {
			const { head, body } = renderIn(
				locale,
				ErrorPage,
				{},
				{
					path: '/s/щщщ',
					routeId: '/s/[spelling]',
					status: 404,
					error: { message: 'x' },
					params: { spelling: 'щщщ' }
				}
			);
			expect(body, locale).toContain(title);
			expect(body, locale).toContain(`action="${prefix}/search"`);
			expect(body, locale).toContain('value="щщщ"');
			expect(body, locale).toContain(`href="${prefix}/new"`);
			expect(head, locale).toContain('<meta name="robots" content="noindex"');
		}
		const broken = renderIn(
			'en',
			ErrorPage,
			{},
			{
				status: 500,
				routeId: '/s/[spelling]',
				error: { message: 'x' },
				params: { spelling: 'x' }
			}
		).body;
		expect(broken).toContain('This page could not be opened');
		expect(broken).not.toContain('href="/en/new"');
	});
});
