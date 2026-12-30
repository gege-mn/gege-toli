import { afterAll, beforeAll, expect, it } from 'vitest';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { madeUp, putDefinitions, putWords } from '#lib/server/test/words.ts';
import { load } from './+page.server.ts';

const review = { by: 1, date: '2026-11-28', basis: 'reviewed' } as const;
const PEAK = { text: 'их уул', meaning: 'өндөр уул' };
const SENSES = [
	{ text: 'газрын гадаргаас өндөрт өргөгдсөн газар', tags: ['хоршоо'], phrases: [PEAK] }
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, [
		madeUp(1, 'aγula'),
		madeUp(2, 'aγula', { cyrillic: ['уула'] }),
		madeUp(3, 'aγulan', { variantOf: 1 }),
		madeUp(4, 'aγul', { status: 'rejected', reviews: [review], replacedBy: 1 }),
		madeUp(6, 'aγum', { status: 'rejected', reviews: [review] }),
		madeUp(5, 'dalai', { cyrillic: ['Уул'], names: ['soum'], en: 'Uul' }),
		madeUp(7, 'yeke aγula', { cyrillic: ['их уул'], kind: 'phrase' }),
		...Array.from({ length: 30 }, (_, i) => madeUp(10 + i, 'baγ', { cyrillic: ['баг'] }))
	]);
	await putDefinitions(db, [{ n: 1, cyrillic: ['уул'], words: [1, 2], senses: SENSES }]);
});
afterAll(() => dispose());

const open = async (id: number) =>
	load(pageEvent(`/w/${id}`, { db, params: { id: String(id) }, user: null }).event);

it('gives an entry its definitions, its place on the shelf and the entries around it', async () => {
	const data = await open(1);
	expect(data.definitions).toEqual([
		{ n: 1, version: 1, writers: [], cyrillic: ['уул'], words: [1], senses: SENSES }
	]);
	expect(data.shelf).toMatchObject({ set: 'words', at: 0, before: false, after: true });
	expect(data.shelf.words.slice(0, 4).map((w) => w.id)).toEqual([1, 2, 3, 10]);
	expect(data.shelf.words).toHaveLength(25);
	expect(data.variants.map((w) => w.id)).toEqual([3]);
	expect(data.alike).toEqual([
		{
			id: 5,
			bichig: madeUp(5, 'dalai').bichig,
			roman: 'dalai',
			cyrillic: ['Уул'],
			kind: 'name',
			status: 'unchecked',
			names: ['soum'],
			en: 'Uul'
		}
	]);
	expect(data.homographs).toMatchObject([{ id: 2, gist: SENSES[0].text }]);
	expect([data.sameCountry, data.inside, data.places]).toEqual([[], [], {}]);
	expect(data.phraseEntries).toEqual({
		[PEAK.text]: { id: 7, bichig: madeUp(7, 'yeke aγula').bichig }
	});
	expect(data).toMatchObject({ version: 1, waiting: null, parts: [], said: null });
	expect(JSON.parse(JSON.stringify(data))).toEqual(data);
});

it('gives an entry of several words those it is made of, and what one of them says of it', async () => {
	const data = await open(7);
	expect(data.definitions).toEqual([]);
	expect(data.parts).toMatchObject([{ id: 1, cyrillic: ['уул'], gist: SENSES[0].text }]);
	expect(data.said).toMatchObject({ by: { id: 1 }, phrase: PEAK });
	expect(data.saidIn).toEqual({ n: 1, writers: [] });
	expect((await open(1)).saidIn).toBeNull();
	expect(JSON.parse(JSON.stringify(data))).toEqual(data);
});

it('opens a rejected entry’s shelf at the right spelling, or where it would stand itself', async () => {
	const { shelf, definitions } = await open(4);
	expect(shelf.words[shelf.at].id).toBe(1);
	expect(definitions).toEqual([]);
	const alone = (await open(6)).shelf;
	expect(alone.at).toBe(-1);
	expect(alone.words[0].id).toBe(1);
});
