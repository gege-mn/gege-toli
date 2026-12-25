import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	abbreviations,
	byAlphabet,
	nameCounts,
	named,
	nameLetters,
	namesFrom,
	partCounts,
	popularNames,
	setCounts,
	wordsOfKind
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
	place(22, 'Орхон', ['aimag', 'soum', 'river'], { within: { soum: [23, 24], river: [23] } }),
	place(23, 'Сэлэнгэ', ['aimag', 'river']),
	place(24, 'Өвөрхангай', ['aimag']),
	place(25, 'Баянгол', ['district', 'soum'], { within: { district: [20], soum: [24] } }),
	place(26, 'Ёрөө', ['soum'], { within: { soum: [23] } }),
	place(27, 'Ерөө', ['soum'], { within: { soum: [23] } }),
	place(28, 'Хөвсгөл', ['lake']),
	place(29, 'Булган', ['aimag', 'soum'], { within: { soum: [29] } }),
	madeUp(30, 'yeke qural', { cyrillic: ['Улсын Их Хурал'], names: ['body'], short: ['УИХ'] }),
	madeUp(31, 'yamun', { cyrillic: ['Сангийн яам'], names: ['body'] }),
	person(40, 'Бат', 300),
	person(41, 'Болд', 900),
	person(42, 'Баяр', 1),
	person(43, 'Билэг', 1),
	person(44, 'Буян'),
	person(45, 'Өлзий', 50),
	person(46, 'Бум', 5000, rejected),
	person(47, 'Ариун', 300),
	place(48, 'Боржигин', ['clan']),
	madeUp(50, 'mongγul', { cyrillic: ['монгол'], names: ['nation'], pos: ['noun'] }),
	madeUp(51, 'aq-a degüü', { cyrillic: ['ах дүү'], kind: 'pair' }),
	madeUp(52, 'öberi ögelen', { cyrillic: ['өвөр мөр'], kind: 'pair' }),
	madeUp(53, 'aq-a eke', { cyrillic: ['ах эх'], kind: 'pair', ...rejected }),
	madeUp(54, 'γar tataqu', { cyrillic: ['гар татах'], kind: 'idiom' })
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

const listed = async (name: Names) => (await named(db, name)).map(({ entry }) => entry.id);

describe('names', () => {
	it('list each country once, by its everyday name, with its full one', async () => {
		const list = await named(db, 'country');
		expect(list.map((c) => [c.entry.id, c.official?.id ?? null, c.entry.en])).toEqual([
			[16, 17, 'Myanmar'],
			[14, null, 'Russia'],
			[12, null, 'South Korea'],
			[10, 11, 'France']
		]);
		expect(list[3].entry).toEqual({
			id: 10,
			bichig: WORDS[3].bichig,
			roman: 'dalai',
			cyrillic: ['Франц'],
			kind: 'name',
			status: 'unchecked',
			names: ['country'],
			en: 'France'
		});
	});

	it('say of an aimag how many soums it has, of the capital its districts', async () => {
		const holds = async (name: Names) =>
			(await named(db, name)).map(({ entry, holds }) => [entry.id, holds]);
		expect(await holds('aimag')).toEqual([
			[29, 1],
			[22, undefined],
			[24, 2],
			[23, 3]
		]);
		expect(await holds('capital')).toEqual([
			[21, undefined],
			[20, 1]
		]);
	});

	it('say of a place where it lies as such a place, be it in one of its own name', async () => {
		const lies = (await named(db, 'soum')).map(({ entry, places }) => [entry.id, places]);
		expect(lies).toEqual([
			[25, ['Өвөрхангай']],
			[29, ['Булган']],
			[27, ['Сэлэнгэ']],
			[26, ['Сэлэнгэ']],
			[22, ['Өвөрхангай', 'Сэлэнгэ']]
		]);
	});

	it('list one that is several things under each, and a people beside the proper names', async () => {
		expect(await listed('river')).toEqual([22, 23]);
		expect(await listed('lake')).toEqual([28]);
		expect(await listed('body')).toEqual([31, 30]);
		expect(await listed('clan')).toEqual([48]);
		expect(await listed('nation')).toEqual([50]);
		expect(await listed('desert')).toEqual([]);
	});

	it('are counted as their pages list them', async () => {
		const counts = await nameCounts(db);
		expect(counts).toEqual({
			person: 7,
			clan: 1,
			country: 4,
			capital: 2,
			aimag: 4,
			district: 1,
			soum: 5,
			river: 2,
			lake: 1,
			body: 2,
			nation: 1
		});
		for (const [name, count] of Object.entries(counts))
			if (name !== 'person') expect(await listed(name as Names), name).toHaveLength(count);
	});
});

it('lists what is more than one word a letter at a time, and every abbreviation', async () => {
	const pairs = await wordsOfKind(db, 'pair', null);
	expect(pairs).toMatchObject({ letters: ['а', 'ө'], letter: 'а' });
	expect(ids(pairs?.entries ?? [])).toEqual([51]);
	expect(ids((await wordsOfKind(db, 'pair', 'ө'))?.entries ?? [])).toEqual([52]);
	expect(await wordsOfKind(db, 'pair', 'б')).toBeNull();
	expect(await wordsOfKind(db, 'proverb', null)).toBeNull();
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
	const sets = { words: 6, people: 8, places: 18, bodies: 2, others: 0 };
	expect(await setCounts(db)).toEqual(sets);
	const { parts, ...rest } = await partCounts(db);
	expect(rest).toEqual({ sets });
	expect(parts).toEqual({ names: 28, pair: 2, idiom: 1, proverb: 0, abbreviations: 3 });
	expect(parts.abbreviations).toBe((await abbreviations(db)).length);
});

it('counts nothing in an empty dictionary', async () => {
	const { db: empty, dispose: close } = await freshDb();
	expect((await partCounts(empty)).parts).toEqual({
		names: 0,
		pair: 0,
		idiom: 0,
		proverb: 0,
		abbreviations: 0
	});
	await close();
});
