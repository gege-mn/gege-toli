import { describe, expect, it } from 'vitest';
import {
	canonicalSenses,
	checkDefinitions,
	DEFINITION_LIMITS,
	definitionProblems,
	formatDefinition,
	lettersOf,
	linker,
	sensesProblems,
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

describe('sensesProblems', () => {
	const L = DEFINITION_LIMITS;
	const FULL = {
		text: 'бичиг зохиол',
		tags: ['шилжсэн'],
		examples: ['ном унших'],
		phrases: [{ text: 'ном эрдэм', meaning: 'боловсрол', examples: ['ном эрдэмтэй хүн'] }]
	};

	it('takes senses as they may be, and none at all', () => {
		for (const senses of [[], [FULL], [{ text: '', phrases: [{ text: 'ном эрдэм' }] }]])
			expect(sensesProblems(senses)).toEqual([]);
	});

	it.each<[string, unknown, string]>([
		['no list', { text: 'ном' }, 'senses are not a list'],
		['nothing', undefined, 'senses are not a list'],
		['no object', ['ном'], 'sense 1 is not an object'],
		['a field there is not', [{ text: 'ном', note: 'x' }], 'sense 1 does not have note'],
		['no text', [{ tags: ['шилжсэн'] }], 'sense 1 text is not text'],
		['a sense that says nothing', [FULL, { text: '' }], 'sense 2 says nothing'],
		['blank text', [{ text: '  ' }], 'sense 1 text is empty'],
		['a space at an end', [{ text: 'ном ' }], 'sense 1 text has a space at an end'],
		['a line break', [{ text: 'ном\nдэвтэр' }], 'sense 1 text has a line break'],
		['another line break', [{ text: 'ном\u2028дэвтэр' }], 'sense 1 text has a line break'],
		['Mongolian script', [{ text: 'ном \u1828' }], 'sense 1 text has Mongolian script'],
		['a joiner', [{ text: 'ном\u200Dнууд' }], 'sense 1 text has a character that does not show'],
		[
			'a narrow space',
			[{ text: 'ном\u202Fын' }],
			'sense 1 text has a character that does not show'
		],
		['a control', [{ text: 'ном\u0000' }], 'sense 1 text has a character that does not show'],
		[
			'a tag there is not',
			[{ text: 'ном', tags: ['сайн'] }],
			'sense 1 tag 1 is not one of the tags'
		],
		['a tag twice', [{ text: 'ном', tags: ['шилжсэн', 'шилжсэн'] }], 'sense 1 has a tag twice'],
		['no tags in a list', [{ text: 'ном', tags: [] }], 'sense 1 tags are an empty list'],
		['an empty example', [{ text: 'ном', examples: [''] }], 'sense 1 example 1 is empty'],
		[
			'an empty meaning',
			[{ text: '', phrases: [{ text: 'ном эрдэм', meaning: '' }] }],
			'sense 1 phrase 1 meaning is empty'
		]
	])('refuses %s', (_, senses, problem) => expect(sensesProblems(senses)).toEqual([problem]));

	it('holds to every limit, and takes what is just within', () => {
		const long = (n: number) => 'н'.repeat(n);
		const many = <T>(n: number, one: T) => Array.from({ length: n }, () => one);
		const at = (more: number) => [
			[{ text: long(L.text + more) }],
			[{ text: 'ном', examples: [long(L.example + more)] }],
			[{ text: 'ном', examples: many(L.examples + more, 'ном') }],
			[{ text: '', phrases: [{ text: long(L.phrase + more) }] }],
			[{ text: '', phrases: [{ text: 'ном', meaning: long(L.meaning + more) }] }],
			[{ text: '', phrases: many(L.phrases + more, { text: 'ном' }) }],
			many(L.senses + more, { text: 'ном' })
		];
		for (const senses of at(0)) expect(sensesProblems(senses)).toEqual([]);
		for (const senses of at(1)) {
			expect(sensesProblems(senses)).toEqual([expect.stringContaining('over')]);
		}
		expect(sensesProblems(many(6, { text: long(L.text) }))).toEqual([
			`the senses are over ${L.whole} characters together`
		]);
	});

	it('are kept in one form, whatever order and letters they came in', () => {
		const { text, tags, examples, phrases } = FULL;
		const senses = canonicalSenses([
			{ phrases, examples, tags, text },
			{ text: 'и\u0306', tags: undefined }
		]);
		expect(JSON.stringify(senses)).toBe(JSON.stringify([FULL, { text: '\u0439' }]));
	});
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
