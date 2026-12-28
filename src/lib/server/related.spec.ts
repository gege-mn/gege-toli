import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Word } from '../words.ts';
import { relatedTo } from './related.ts';
import { freshDb } from './test/db.ts';
import { madeUp, putDefinitions, putWords } from './test/words.ts';

const review = { by: 1, date: '2026-11-28', basis: 'reviewed' } as const;
const WORDS: Word[] = [
	// хар: the colour, the verb, a name and a soum.
	madeUp(1, 'qara', { cyrillic: ['хар'] }),
	madeUp(2, 'qaraqu', { cyrillic: ['хар', 'харах'] }),
	madeUp(3, 'qara', { cyrillic: ['Хар'], names: ['person'], bearers: 12 }),
	madeUp(4, 'qaru', { cyrillic: ['Хар'], names: ['person'], bearers: 40 }),
	madeUp(5, 'qar-a', { cyrillic: ['хар'], variantOf: 1 }),
	madeUp(6, 'qari', { cyrillic: ['хар'], status: 'rejected', reviews: [review], replacedBy: 1 }),
	// Spelled as 1 is, but another word.
	madeUp(7, 'qara', { cyrillic: ['хара'] }),
	// Spelled as 1 is too, and wrong for what it was to say.
	madeUp(9, 'qara', { cyrillic: ['хараа'], status: 'rejected', reviews: [review] }),
	madeUp(8, 'aγula', { cyrillic: ['уул', 'хар'] }),
	madeUp(10, 'dalai', { cyrillic: ['Франц'], names: ['country'], code: 'FR' }),
	madeUp(11, 'dalai ulus', { cyrillic: ['Франц Улс'], names: ['country'], code: 'FR' }),
	madeUp(20, 'orqun', { cyrillic: ['Орхон'], names: ['aimag'] }),
	madeUp(21, 'selengge', { cyrillic: ['Сэлэнгэ'], names: ['aimag'] }),
	madeUp(22, 'sum-a', { cyrillic: ['Өндөр'], names: ['soum'], within: { soum: [20, 21] } }),
	madeUp(23, 'sumu', { cyrillic: ['Жаргалант'], names: ['soum'], within: { soum: [20] } }),
	madeUp(24, 'sum', {
		cyrillic: ['Алаг'],
		names: ['soum'],
		within: { soum: [20] },
		status: 'rejected',
		reviews: [review]
	}),
	// One entry for the aimag and the soum in it.
	madeUp(25, 'bulaγan', { cyrillic: ['Булган'], names: ['aimag', 'soum'], within: { soum: [25] } }),
	madeUp(26, 'mogod', { cyrillic: ['Могод'], names: ['soum'], within: { soum: [25] } }),
	madeUp(27, 'yerüge', {
		cyrillic: ['Ерөө'],
		names: ['soum', 'river'],
		within: { soum: [21], river: [20, 21] }
	})
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, WORDS);
	await putDefinitions(db, [
		{ n: 1, cyrillic: ['хар'], words: [1], senses: [{ text: 'нүүрсний өнгө' }] },
		{ n: 2, cyrillic: ['харах'], words: [2], senses: [{ text: 'нүдээр үзэх' }] }
	]);
});
afterAll(() => dispose());

const around = async (id: number) => {
	const related = await relatedTo(
		db,
		WORDS.find((w) => w.id === id)!
	);
	const ids = (list: readonly { id: number }[]) => list.map((e) => e.id);
	const { inside, places, ...rest } = related;
	const lists = [
		...Object.entries(rest).map(([key, list]) => [key, ids(list)] as const),
		...inside.map(({ name, entries }) => [`${name} in it`, ids(entries)] as const),
		...Object.entries(places).map(([name, list]) => [`${name} in`, ids(list)] as const)
	];
	return Object.fromEntries(lists.filter(([, list]) => list.length > 0));
};

describe('relatedTo', () => {
	it('tells the words with the same headword apart from those only spelled the same', async () => {
		expect(await around(1)).toEqual({ variants: [5], alike: [2, 4, 3], homographs: [7] });
		const { alike, homographs } = await relatedTo(db, WORDS[1]);
		expect(alike[0]).toMatchObject({ id: 1, cyrillic: ['хар'], gist: 'нүүрсний өнгө' });
		expect(alike[2]).toEqual({
			id: 4,
			bichig: WORDS[3].bichig,
			roman: 'qaru',
			cyrillic: ['Хар'],
			kind: 'name',
			status: 'unchecked',
			names: ['person']
		});
		expect(homographs).toEqual([]);
		expect(await around(7)).toEqual({ homographs: [1, 3] });
		expect((await relatedTo(db, WORDS[6])).homographs[0].gist).toBe('нүүрсний өнгө');
	});

	it('knows a word’s other spellings from any of them, and not as other words', async () => {
		expect(await around(5)).toEqual({ variants: [1], alike: [2, 4, 3] });
		expect(await around(6)).toEqual({ alike: [2, 5, 4, 3] });
	});

	it('names a country’s other names, where a place lies, and what lies in it', async () => {
		expect(await around(10)).toEqual({ sameCountry: [11] });
		expect(await around(20)).toEqual({ 'soum in it': [23, 22], 'river in it': [27] });
		expect(await around(22)).toEqual({ 'soum in': [20, 21] });
		expect(await around(8)).toEqual({});
	});

	it('tells the soum from the river of its name, and the aimag from the soum in it', async () => {
		expect(await around(27)).toEqual({ 'soum in': [21], 'river in': [20, 21] });
		expect(await around(21)).toEqual({ 'soum in it': [27, 22], 'river in it': [27] });
		expect(await around(25)).toEqual({ 'soum in it': [25, 26], 'soum in': [25] });
	});
});
