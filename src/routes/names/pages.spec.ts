import { isHttpError } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Component } from 'svelte';
import type { Locale } from '#lib/paraglide/runtime.js';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent, props } from '#lib/server/test/page.ts';
import { madeUp, putWords } from '#lib/server/test/words.ts';
import { renderIn, skippedHeading, strayInvisibles, unhyphenated } from '#lib/testing/render.ts';
import type { Names, Word } from '#lib/words.ts';
import { load as kindLoad } from '../kinds/[kind]/+page.server.ts';
import KindPage from '../kinds/[kind]/+page.svelte';
import { load as overviewLoad } from './+page.server.ts';
import OverviewPage from './+page.svelte';
import { load as namesLoad } from './[of]/+page.server.ts';
import NamesPage from './[of]/+page.svelte';

const named = (id: number, cyrillic: string, names: Names[], over: Partial<Word> = {}) =>
	madeUp(id, 'dalai', { cyrillic: [cyrillic], names, ...over });
const SOUMS = 401;

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, [
		named(1, 'Бат', ['person'], { bearers: 1204 }),
		named(2, 'Дорж', ['person'], { bearers: 7 }),
		named(10, 'Архангай', ['aimag']),
		named(11, 'Орхон', ['river'], { within: { river: [10] }, en: 'Orkhon' }),
		named(12, 'Өгий нуур', ['lake'], { within: { lake: [10] } }),
		named(13, 'Цагаан сар', ['holiday']),
		madeUp(20, 'mongγul', { cyrillic: ['монгол'], names: ['nation'] }),
		madeUp(30, 'aq-a degüü', { cyrillic: ['ах дүү'], kind: 'pair' }),
		madeUp(31, 'ger bara', { cyrillic: ['гэр бараа'], kind: 'pair' }),
		...Array.from({ length: SOUMS }, (_, i) =>
			named(1000 + i, i === 0 ? 'Могод' : 'Баян', ['soum'], { within: { soum: [10] } })
		)
	]);
});
afterAll(() => dispose());

async function open(load: (event: never) => unknown, path: string, params = {}) {
	try {
		return await load(pageEvent(path, { db, params, user: null }).event);
	} catch (e) {
		if (isHttpError(e)) return e.status;
		throw e;
	}
}
const list = (of: string, query = '') => open(namesLoad, `/names/${of}${query}`, { of });
const page = (component: unknown, data: unknown, locale: Locale = 'en') =>
	renderIn(locale, component as Component<Record<string, unknown>>, props(data)).body;
const LOCALES: Locale[] = ['mn-Mong', 'mn-MN', 'en'];

describe('the proper nouns', () => {
	it('stand by group, each kind of name there is with how many it has', async () => {
		const data = await open(overviewLoad, '/names');
		expect(data).toEqual({
			groups: [
				{ group: 'people', names: [{ name: 'person', count: 2 }] },
				{
					group: 'places',
					names: [
						{ name: 'aimag', count: 1 },
						{ name: 'soum', count: SOUMS }
					]
				},
				{
					group: 'waters',
					names: [
						{ name: 'lake', count: 1 },
						{ name: 'river', count: 1 }
					]
				},
				{ group: 'nations', names: [{ name: 'nation', count: 1 }] },
				{ group: 'culture', names: [{ name: 'holiday', count: 1 }] }
			]
		});
		const body = page(OverviewPage, data);
		expect(body).toMatch(/href="\/en\/names\/lake"[^>]*>.*Lakes?.*1</is);
		for (const locale of LOCALES) {
			const body = page(OverviewPage, data, locale);
			expect(strayInvisibles(body), locale).toEqual([]);
			expect(skippedHeading(body), locale).toBeNull();
		}
	});

	it('are listed a kind to a page, with the other kinds of their group beside them', async () => {
		const data = await list('river');
		expect(data).toMatchObject({ of: 'river', group: 'waters', count: 1, letter: null });
		const body = page(NamesPage, data);
		expect(body).toContain('href="/en/w/11"');
		expect(body).toMatch(/href="\/en\/names\/lake"/);
		expect(body).toContain('Orkhon');
		expect(unhyphenated(page(NamesPage, data, 'mn-MN'))).toContain('Архангай');
	});

	it('open at a letter where they are many, people’s names at those most bear', async () => {
		const all = await list('soum');
		expect(all).toMatchObject({ letters: ['Б', 'М'], letter: 'Б', count: SOUMS });
		expect((all as { names: unknown[] }).names).toHaveLength(SOUMS - 1);
		expect(await list('soum', `?letter=${encodeURIComponent('М')}`)).toMatchObject({
			letter: 'М',
			names: [{ entry: { id: 1000 }, places: ['Архангай'] }]
		});
		const people = await list('person');
		expect(people).toMatchObject({ letters: ['Б', 'Д'], letter: null });
		expect(page(NamesPage, people)).toContain('1,204');
	});

	it('are not found where there are none', async () => {
		expect(await list('desert')).toBe(404);
		expect(await list('nonsense')).toBe(404);
		expect(await list('person', `?letter=${encodeURIComponent('Щ')}`)).toBe(404);
	});
});

describe('what is more than one word', () => {
	const kind = (kind: string, query = '') => open(kindLoad, `/kinds/${kind}${query}`, { kind });

	it('is listed a kind to a page, open at its first letter or the one asked for', async () => {
		const data = await kind('pair');
		expect(data).toMatchObject({ letters: ['а', 'г'], letter: 'а', entries: [{ id: 30 }] });
		for (const locale of LOCALES) {
			const body = page(KindPage, data, locale);
			expect(body, locale).toContain('/w/30"');
			expect(strayInvisibles(body), locale).toEqual([]);
		}
		expect(await kind('pair', `?letter=${encodeURIComponent('г')}`)).toMatchObject({
			letter: 'г',
			entries: [{ id: 31 }]
		});
		expect(await kind('proverb')).toBe(404);
		expect(await kind('word')).toBe(404);
	});
});
