import { expect, it } from 'vitest';
import { checkDefinitions } from './definitions.ts';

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
