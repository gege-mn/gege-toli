import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	abbreviations,
	aimags,
	bodies,
	byAlphabet,
	countries,
	nameLetters,
	namesFrom,
	otherPlaces,
	partCounts,
	popularNames,
	setCounts
} from './lists.ts';
import { freshDb } from './test/db.ts';
import { madeUp, putWords } from './test/words.ts';
import type { Names, Word } from '../words.ts';

const place = (id: number, cyrillic: string, names: Names[], over: Partial<Word> = {}) =>
	madeUp(id, 'dalai', { cyrillic: [cyrillic], names, ...over });
const person = (id: number, cyrillic: string, bearers?: number, over: Partial<Word> = {}) =>
	madeUp(id, 'dalai', {
		cyrillic: [cyrillic],
		names: ['person'],
		...(bearers === undefined ? {} : { bearers }),
		...over
	});
const rejected = {
	status: 'rejected',
	reviews: [{ by: 1, date: '2026-11-28', basis: 'reviewed' }]
} satisfies Partial<Word>;

const WORDS: Word[] = [
	madeUp(1, 'aγula'),
	madeUp(2, 'kijaγarlaγdamal qariγučalγa-tai kompani', {
		cyrillic: ['хязгаарлагдмал хариуцлагатай компани'],
		short: ['ХХК', 'ХХКомпани']
	}),
	madeUp(3, 'ger', rejected),
	place(10, 'Франц', ['country'], { code: 'FR', en: 'France' }),
	place(11, 'Бүгд Найрамдах Франц Улс', ['country'], { code: 'FR' }),
	place(12, 'Өмнөд Солонгос', ['country'], { code: 'KR', en: 'South Korea' }),
	place(13, 'Франс', ['country'], { code: 'FR', variantOf: 10, cyrillic: ['Франс', 'Франц'] }),
	place(14, 'Орос', ['country'], { code: 'RU', en: 'Russia' }),
	place(15, 'Унгар', ['country'], { code: 'HU', ...rejected }),
	place(16, 'Мьянмар', ['country'], { code: 'MM', en: 'Myanmar' }),
	place(17, 'Бүгд Найрамдах Мьянмар Холбооны Улс', ['country'], { code: 'MM' }),
	place(18, 'Бирм', ['country'], { code: 'MM' }),
	place(20, 'Улаанбаатар', ['capital']),
	place(21, 'Бээжин', ['capital']),
	place(22, 'Орхон', ['aimag', 'soum', 'river'], { within: [23, 24] }),
	place(23, 'Сэлэнгэ', ['aimag', 'river']),
	place(24, 'Өвөрхангай', ['aimag']),
	place(25, 'Баянгол', ['district', 'soum'], { within: [20, 24] }),
	place(26, 'Ёрөө', ['soum'], { within: [23] }),
	place(27, 'Ерөө', ['soum'], { within: [23] }),
	place(28, 'Хөвсгөл', ['lake']),
	place(29, 'Булган', ['aimag', 'soum'], { within: [29] }),
	madeUp(30, 'yeke qural', { cyrillic: ['Улсын Их Хурал'], names: ['body'], short: ['УИХ'] }),
	madeUp(31, 'yamun', { cyrillic: ['Сангийн яам'], names: ['body'] }),
	person(40, 'Бат', 300),
	person(41, 'Болд', 900),
	person(42, 'Баяр', 1),
	person(43, 'Билэг', 1),
	person(44, 'Буян'),
	person(45, 'Өлзий', 50),
	person(46, 'Бум', 5000, rejected),
	person(47, 'Ариун', 300)
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, WORDS);
});
afterAll(() => dispose());

const ids = (list: readonly { id: number }[]) => list.map((e) => e.id);

it('byAlphabet puts ё, ө and ү where the alphabet has them, and a shorter word first', () => {
	const words = [
		'үүр',
		'яр',
		'ус',
		'өнөр',
		'ор',
		'пар',
		'ёс',
		'ерөөл',
		'жад',
		'их хурал',
		'ихэр',
		'Их'
	];
	expect(words.sort(byAlphabet)).toEqual([
		'ерөөл',
		'ёс',
		'жад',
		'Их',
		'их хурал',
		'ихэр',
		'ор',
		'өнөр',
		'пар',
		'ус',
		'үүр',
		'яр'
	]);
});

describe('places', () => {
	it('lists each country once, by its everyday name, with its full one', async () => {
		const list = await countries(db);
		expect(list.map((c) => [c.code, c.entry.id, c.official?.id ?? null, c.en])).toEqual([
			['MM', 16, 17, 'Myanmar'],
			['RU', 14, null, 'Russia'],
			['KR', 12, null, 'South Korea'],
			['FR', 10, 11, 'France']
		]);
		expect(list[3].entry).toEqual({
			id: 10,
			bichig: WORDS[3].bichig,
			roman: 'dalai',
			cyrillic: ['Франц'],
			status: 'unchecked',
			names: ['country'],
			en: 'France'
		});
	});

	it('lists the capital’s districts, then each aimag’s soums, one under every aimag it lies in', async () => {
		expect((await aimags(db)).map((a) => [a.entry.id, ids(a.inside)])).toEqual([
			[20, [25]],
			[29, [29]],
			[22, []],
			[24, [25, 22]],
			[23, [27, 26, 22]]
		]);
	});

	it('lists the others by kind, one that is several things under each', async () => {
		expect((await otherPlaces(db)).map((g) => [g.kind, ids(g.entries)])).toEqual([
			['capital', [21, 20]],
			['river', [22, 23]],
			['lake', [28]]
		]);
	});
});

it('lists the bodies of the state by name, and every abbreviation', async () => {
	expect(ids(await bodies(db))).toEqual([31, 30]);
	expect((await abbreviations(db)).map((a) => [a.short, a.entry.id])).toEqual([
		['УИХ', 30],
		['ХХК', 2],
		['ХХКомпани', 2]
	]);
});

describe('people’s names', () => {
	it('come most borne first', async () => {
		expect((await popularNames(db, 3)).map((n) => [n.id, n.bearers])).toEqual([
			[41, 900],
			[40, 300],
			[47, 300]
		]);
	});

	it('go by their first letter, in the order of the alphabet, a page at a time', async () => {
		expect(await nameLetters(db)).toEqual(['А', 'Б', 'Ө']);
		const first = await namesFrom(db, 'Б', null, 2);
		expect([ids(first.names), first.next]).toEqual([[41, 40], 40]);
		const second = await namesFrom(db, 'Б', first.next, 1);
		expect([ids(second.names), second.next]).toEqual([[42], 42]);
		const third = await namesFrom(db, 'Б', second.next, 2);
		expect([ids(third.names), third.next]).toEqual([[43, 44], null]);
		expect(third.names[1]).not.toHaveProperty('bearers');
		expect(await namesFrom(db, 'Б', 44, 2)).toEqual({ names: [], next: null });
		expect(await namesFrom(db, 'Щ', null, 2)).toEqual({ names: [], next: null });
	});
});

it('counts the live entries of each set, and what each list has', async () => {
	const sets = { words: 2, people: 7, places: 18, bodies: 2 };
	expect(await setCounts(db)).toEqual(sets);
	const { parts, ...rest } = await partCounts(db);
	expect(rest).toEqual({ sets });
	expect(parts).toEqual({ names: 7, countries: 4, places: 10, bodies: 2, abbreviations: 3 });
	expect(parts.countries).toBe((await countries(db)).length);
	expect(parts.abbreviations).toBe((await abbreviations(db)).length);
});

it('counts nothing in an empty dictionary', async () => {
	const { db: empty, dispose: close } = await freshDb();
	expect((await partCounts(empty)).parts).toEqual({
		names: 0,
		countries: 0,
		places: 0,
		bodies: 0,
		abbreviations: 0
	});
	await close();
});
