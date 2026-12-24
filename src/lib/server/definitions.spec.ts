import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Definition } from '../definitions.ts';
import { cut, definitionsOf, gists } from './definitions.ts';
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
			{ ...DEFINITIONS[1], words: [4] },
			{ ...DEFINITIONS[0], words: [4] }
		]);
		expect(await definitionsOf(db, 5)).toEqual([{ ...DEFINITIONS[1], words: [5] }]);
		expect(await definitionsOf(db, 7)).toEqual([]);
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

it('cut leaves a short text alone, and breaks a word only when it must', () => {
	expect(cut('уул ус', 6)).toBe('уул ус');
	expect(cut('уул ус', 5)).toBe('уул…');
	expect(cut('халдваргүйжүүлэгч', 8)).toBe('халдварг…');
});
