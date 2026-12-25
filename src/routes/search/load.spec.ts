import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Hit, Results } from '#lib/server/search.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { answer, dataOf, routeEvent } from '#lib/server/test/route.ts';
import { madeUp, putDefinitions, putWords } from '#lib/server/test/words.ts';
import type { WordSet } from '#lib/sets.ts';
import { load } from './+page.server.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, [
		madeUp(1, 'batu', { cyrillic: ['бат'] }),
		madeUp(2, 'batu', { cyrillic: ['Бат'], names: ['person'], bearers: 5 }),
		madeUp(3, 'batubayar', { cyrillic: ['Батбаяр'], names: ['person'], bearers: 900 }),
		...Array.from({ length: 70 }, (_, i) => madeUp(100 + i, 'nara', { cyrillic: ['нар'] }))
	]);
	await putDefinitions(db, [
		{ n: 1, cyrillic: ['бат'], words: [1], senses: [{ text: 'бөх, хатуу' }] }
	]);
});
afterAll(() => dispose());

interface Data {
	set: WordSet | null;
	sets: Record<WordSet, number> | null;
	results: Results | null;
	near: { q: string; hits: Hit[] } | null;
}
const open = async (query: Record<string, string>) =>
	dataOf<Data>(
		await answer(() =>
			load(routeEvent({ db, path: `/search?${new URLSearchParams(query)}` }) as never)
		)
	);
const ids = (hits: readonly { id: number }[] | undefined) => hits?.map((h) => h.id);

it('searches one set when asked, and counts each', async () => {
	const all = await open({ q: 'бат' });
	expect(all.set).toBeNull();
	expect(ids(all.results?.hits)).toEqual([1, 2, 3]);
	expect(all.results?.hits[0]).toMatchObject({ gist: 'бөх, хатуу' });
	const people = await open({ q: 'бат', in: 'people' });
	expect(people.set).toBe('people');
	expect(ids(people.results?.hits)).toEqual([2, 3]);
	expect(people.results?.total).toBe(2);
	const sets = { words: 1, people: 2, places: 0, bodies: 0, others: 0 };
	expect([all.sets, people.sets]).toEqual([sets, sets]);
	expect((await open({ q: 'бат', in: 'nonsense' })).set).toBeNull();
});

it('gives sixty to a page', async () => {
	const { results } = await open({ q: 'нар' });
	expect(results).toMatchObject({ limit: 60, total: 70, nextOffset: 60 });
	expect((await open({ q: 'нар', offset: '60' })).results?.hits).toHaveLength(10);
});

it('looks for close words in the set that was asked for', async () => {
	expect(ids((await open({ q: 'батщщ', in: 'people' })).near?.hits)).toEqual([2, 3]);
	expect((await open({ q: 'батщщ', in: 'places' })).near).toBeNull();
});
