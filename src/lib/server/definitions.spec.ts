import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Definition } from '../definitions.ts';
import { definitionAt, definitionsOf, gists, latestDefinition } from './definitions.ts';
import { freshDb } from './test/db.ts';
import { putDefinitions } from './test/words.ts';

const LONG =
	'газрын гадаргаас өндөрт өргөгдсөн, хажуу нь налуу, орой нь шовх буюу мөлгөр, хад чулуутай газар';
const DEFINITIONS: Definition[] = [
	{ n: 9, cyrillic: ['хар'], homonym: 2, words: [4], senses: [{ text: 'нүдээр үзэх' }] },
	{
		n: 7,
		cyrillic: ['хар'],
		homonym: 1,
		words: [4, 5],
		senses: [
			{ text: '', phrases: [{ text: 'хар ус', meaning: 'цэвэр ус' }] },
			{ text: 'нүүрсний өнгө', tags: ['шилжсэн'] }
		]
	},
	{ n: 8, cyrillic: ['уул'], words: [6], senses: [{ text: LONG }] },
	{ n: 10, cyrillic: ['их'], words: [8], senses: [{ text: '', phrases: [{ text: 'их л' }] }] }
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putDefinitions(db, DEFINITIONS);
});
afterAll(() => dispose());

describe('definitionsOf', () => {
	it('gives an entry its definitions in the order of the set', async () => {
		expect(await definitionsOf(db, 4)).toEqual([
			{ ...DEFINITIONS[1], words: [4], version: 1, writers: [] },
			{ ...DEFINITIONS[0], words: [4], version: 1, writers: [] }
		]);
		expect(await definitionsOf(db, 5)).toMatchObject([{ n: 7, words: [5] }]);
		expect(await definitionsOf(db, 7)).toEqual([]);
	});
});

describe('definitionAt', () => {
	it('gives one of the set that nobody has changed, with all its entries', async () => {
		const first = { ...DEFINITIONS[1], version: 1, writers: [] };
		expect(await definitionAt(db, 7, 1)).toEqual(first);
		expect(await latestDefinition(db, 7)).toEqual(first);
		expect(await definitionAt(db, 7, 2)).toBeNull();
		expect(await definitionAt(db, 99, 1)).toBeNull();
		expect(await latestDefinition(db, 99)).toBeNull();
	});
});

describe('gists', () => {
	it('gives each entry its first sense that says something', async () => {
		expect(await gists(db, [4, 5, 7, 8])).toEqual(
			new Map([
				[4, 'нүүрсний өнгө'],
				[5, 'нүүрсний өнгө']
			])
		);
		expect(await gists(db, [])).toEqual(new Map());
	});

	it('cuts a long one at a word’s end', async () => {
		expect((await gists(db, [6])).get(6)).toBe(
			'газрын гадаргаас өндөрт өргөгдсөн, хажуу нь налуу, орой нь шовх буюу мөлгөр, хад…'
		);
		expect((await gists(db, [6], 34)).get(6)).toBe('газрын гадаргаас өндөрт өргөгдсөн…');
	});
});
