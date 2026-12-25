import { describe, expect, it } from 'vitest';
import {
	checkDefinitions,
	definitionProblems,
	formatDefinition,
	lettersOf,
	linker,
	type Definition,
	type Letters
} from './definitions.ts';
import type { Word } from './words.ts';

const definition = (over: Record<string, unknown> = {}) => {
	const { n = 1, cyrillic = ['ном'], homonym, words = [3, 5], senses, ...rest } = over;
	return {
		n,
		cyrillic,
		...(homonym === undefined ? {} : { homonym }),
		words,
		senses: senses ?? [
			{ text: 'бичиг зохиол', tags: ['шилжсэн'], phrases: [{ text: 'ном эрдэм' }] }
		],
		...rest
	};
};
const file = (...lines: object[]) => lines.map((line) => JSON.stringify(line) + '\n').join('');
const live = new Set([3, 5]);
const check = (...lines: object[]) => checkDefinitions(file(...lines), live);

it('takes a set in its canonical form', () => {
	expect(check(definition(), definition({ n: 2, homonym: 2, words: [] }))).toEqual([]);
	expect(check(definition({ senses: [{ text: '', phrases: [{ text: 'ном эрдэм' }] }] }))).toEqual(
		[]
	);
});

it('says what is wrong with a line', () => {
	for (const over of [
		{ n: 2 },
		{ cyrillic: [] },
		{ cyrillic: ['Ном'] },
		{ homonym: 0 },
		{ words: ['3'] },
		{ senses: [] },
		{ senses: [{ text: '' }] },
		{ senses: [{ text: ' ном' }] },
		{ senses: [{ text: 'ном', phrases: [] }] },
		{ note: 'x' }
	])
		expect(check(definition(over)), JSON.stringify(over)).toHaveLength(1);
	expect(check(definition({ words: [5, 3] }))).toEqual([
		'definitions.jsonl:1: words must be ascending, each once'
	]);
	expect(check(definition({ words: [3, 4] }))).toEqual([
		'definitions.jsonl:1: defines 4, which is no live entry'
	]);
	const { n, words, ...rest } = definition();
	expect(check({ words, n, ...rest })).toHaveLength(1);
	expect(checkDefinitions(file(definition()).trim(), live)).toHaveLength(1);
	expect(checkDefinitions('{\n', live)).toEqual(['definitions.jsonl:1: not JSON']);
});

it('judges a definition on its own, whatever its number', () => {
	expect(definitionProblems(definition({ n: 7 }))).toEqual([]);
	expect(definitionProblems(definition({ n: 0 }))).toHaveLength(1);
	expect(definitionProblems('ном')).toHaveLength(1);
});

it('escapes invisible characters and rejects them raw', () => {
	const joined = definition({ senses: [{ text: 'ном\u200Dнууд' }] }) as unknown as Definition;
	const line = formatDefinition(joined);
	expect(line).toContain('ном\\u200Dнууд');
	expect(checkDefinitions(line + '\n', live)).toEqual([]);
	expect(check(joined)).toEqual(['definitions.jsonl:1: not in canonical form']);
});

describe('linker', () => {
	const word = (id: number, roman: string, over: Partial<Word> = {}) =>
		({
			id,
			roman,
			cyrillic: ['хаа'],
			kind: over.names ? 'name' : 'word',
			status: 'unchecked',
			...over
		}) as Word;
	const link = (words: Word[], cyrillic: string[], told: Partial<Letters> = {}) =>
		linker(words, { letters: {}, names: {}, ...told })({ n: 1, cyrillic });

	it('makes one of the letters that are written alike', () => {
		expect(lettersOf('qamiγ-a')).toBe(lettersOf('kamiga'));
		expect(lettersOf('ödür')).toBe(lettersOf('utur'));
		expect(lettersOf('bey-e')).toBe('baia');
		expect(lettersOf('yeke')).toBe('aka');
	});

	it('ties a definition to the live words written as its headword', () => {
		const words = [
			word(3, 'qa'),
			word(4, 'qa', { status: 'rejected' }),
			word(5, 'qa', { names: ['person'] }),
			word(6, 'qaγ-a', { cyrillic: ['хаах', 'хаа'] }),
			word(7, 'nom', { cyrillic: ['ном'] })
		];
		expect(link(words, ['хаа'], { letters: { 1: null } })).toEqual([3, 6]);
		expect(link(words, ['зам'])).toEqual([]);
	});

	it('looks for its other forms only where its headword has no entry', () => {
		const words = [
			word(3, 'maqa', { cyrillic: ['мах'] }),
			word(5, 'maqan', { cyrillic: ['махан'] })
		];
		expect(link(words, ['мах', 'махан'])).toEqual([3]);
		expect(link(words, ['махн', 'махан'])).toEqual([5]);
	});

	it('tells words written alike apart by their letters', () => {
		const words = [word(3, 'qa'), word(5, 'qamiγ-a'), word(7, 'qaγ-a')];
		expect(link(words, ['хаа'], { letters: { 1: 'kamika' } })).toEqual([5]);
		expect(link(words, ['хаа'], { letters: { 1: 'ka kaka' } })).toEqual([3, 7]);
		expect(link(words, ['хаа'], { letters: { 1: null } })).toEqual([3, 5, 7]);
		expect(link(words, ['хаа'], { letters: { 1: 'karaka' } })).toEqual([3, 5, 7]);
	});

	it('leaves one it is told nothing about with the oldest word, however spelled', () => {
		const words = [
			word(100_001, 'qamiγ-a'),
			word(100_002, 'qan', { variantOf: 3 }),
			word(3, 'qa'),
			word(5, 'γa')
		];
		expect(link(words, ['хаа'])).toEqual([3, 5, 100_002]);
	});

	it('ties the definition of a place to the place as well', () => {
		const words = [
			word(3, 'mongγul', { cyrillic: ['монгол'] }),
			word(5, 'mongγul', { cyrillic: ['Монгол'], names: ['person'] }),
			word(6, 'mongγul', { cyrillic: ['Монгол'], names: ['country'] })
		];
		expect(link(words, ['монгол'], { names: { 1: 'Монгол' } })).toEqual([3, 6]);
	});
});
