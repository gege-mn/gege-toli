import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { toScript } from '../bichig/roman.ts';
import type { Word } from '../words.ts';
import { setNamed, shelfAround, shelfAt, shelfFrom } from './shelf.ts';
import { freshDb } from './test/db.ts';
import { madeUp as word, putWords } from './test/words.ts';

const rejected = {
	status: 'rejected',
	reviews: [{ by: 1, date: '2026-11-28', basis: 'reviewed' }]
} satisfies Partial<Word>;

// In the order of the script: a, o, n, b, q, m, s, t, d, ǰ, y, r. Number 12 is spelled as 3 is.
const WORDS = [
	word(7, 'aγula', { cyrillic: ['уул', 'агуул'] }),
	word(5, 'odu'),
	word(3, 'nara'),
	word(12, 'nara', { status: 'checked' }),
	word(9, 'mal', rejected),
	word(1, 'sara'),
	word(4, 'dalai'),
	word(6, 'dalai', { cyrillic: ['Далай', 'Далаи'], names: ['person'], bearers: 40 }),
	word(8, 'dalai yeke', { cyrillic: ['Далай Их'], names: ['soum', 'lake'] })
];
const byId = new Map(WORDS.map((w) => [w.id, w]));

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, WORDS);
});
afterAll(() => dispose());

const opened = async (id: number, before: number, after: number) => {
	const shelf = await shelfAround(db, byId.get(id)!, before, after);
	return { ...shelf, words: shelf.words.map((w) => w.id) };
};
const from = async (
	...args: Parameters<typeof shelfFrom> extends [unknown, ...infer A] ? A : never
) => {
	const shelf = await shelfFrom(db, ...args);
	return shelf && { ...shelf, words: shelf.words.map((w) => w.id) };
};

describe('shelfAround', () => {
	it('stands an entry among its live neighbours, in the order of the script then by number', async () => {
		expect(await opened(3, 24, 24)).toEqual({
			set: 'words',
			words: [7, 5, 3, 12, 1, 4],
			at: 2,
			before: false,
			after: false
		});
		expect(await opened(12, 1, 1)).toEqual({
			set: 'words',
			words: [3, 12, 1],
			at: 1,
			before: true,
			after: true
		});
	});

	it('opens at the place a rejected entry would have', async () => {
		expect(await opened(9, 2, 1)).toEqual({
			set: 'words',
			words: [3, 12, 1],
			at: -1,
			before: true,
			after: true
		});
	});

	it('keeps each set to itself, and says what a name names', async () => {
		expect(await shelfAround(db, byId.get(8)!, 3, 3)).toEqual({
			set: 'places',
			words: [
				{ id: 8, bichig: toScript('dalai yeke'), cyrillic: 'Далай Их', names: ['soum', 'lake'] }
			],
			at: 0,
			before: false,
			after: false
		});
		const [first] = (await shelfAround(db, byId.get(7)!, 0, 0)).words;
		expect(first).toEqual({ id: 7, bichig: toScript('aγula'), cyrillic: 'уул' });
	});
});

describe('shelfFrom', () => {
	it('goes on after an entry, and before one, without it', async () => {
		expect(await from('words', 3, 'after', 2)).toEqual({
			set: 'words',
			words: [12, 1],
			at: -1,
			before: true,
			after: true
		});
		expect(await from('words', 12, 'before', 2)).toEqual({
			set: 'words',
			words: [5, 3],
			at: -1,
			before: true,
			after: true
		});
		expect(await from('words', 1, 'after', 5)).toMatchObject({ words: [4], after: false });
		expect(await from('words', 4, 'after', 5)).toMatchObject({
			words: [],
			before: true,
			after: false
		});
	});

	it('starts at either end with no entry', async () => {
		expect(await from('words', null, 'after', 2)).toEqual({
			set: 'words',
			words: [7, 5],
			at: -1,
			before: false,
			after: true
		});
		expect(await from('words', null, 'before', 2)).toEqual({
			set: 'words',
			words: [1, 4],
			at: -1,
			before: true,
			after: false
		});
		expect(await from('bodies', null, 'after', 2)).toMatchObject({
			words: [],
			before: false,
			after: false
		});
	});

	it('goes on from the place of an entry that has left the shelf, and knows one that never was', async () => {
		expect(await from('words', 9, 'after', 1)).toMatchObject({ words: [1], before: true });
		expect(await from('people', 1, 'after', 5)).toMatchObject({ words: [6], before: false });
		expect(await from('words', 99, 'after', 1)).toBeNull();
		expect(await shelfAt(db, 'words', 99, 1, 1)).toBeNull();
	});
});

it('setNamed knows the sets by name', () => {
	expect(setNamed('people')).toBe('people');
	expect(setNamed('persons')).toBeNull();
	expect(setNamed(null)).toBeNull();
});
