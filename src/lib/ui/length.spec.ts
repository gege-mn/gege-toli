import { describe, expect, it } from 'vitest';
import { toScript } from '../bichig/roman.ts';
import { columnsOf, evenLength, lengthOf, longestWord, placesOf } from './length.ts';

const script = (roman: string) => {
	const text = toScript(roman);
	if (!text) throw new Error(roman);
	return text;
};

describe('how long a word runs, from its letters', () => {
	it('tells a letter by its place, and by the selector on it', () => {
		expect(placesOf(script('ger'))).toEqual(['182div', '1821mc', '1837f']);
		expect(placesOf(script('nam-a')).at(-1)).toMatch(/^1820a/);
		expect(placesOf(script('d1a'))[0]).toBe('1833iv1');
		expect(placesOf('12-')).toEqual(['31', '32', '1806']);
	});

	it('grows with the word, and is never less than a letter', () => {
		expect(lengthOf(script('qaγan'))).toBeGreaterThan(lengthOf(script('qan')));
		expect(lengthOf(script('a'))).toBeGreaterThanOrEqual(0.9);
	});

	it('of a text is that of the longest of its words, however they are parted', () => {
		const words = ['mongγul', 'bičig'].map(script);
		const longest = Math.max(...words.map(lengthOf));
		expect(longestWord(words.join(' '))).toBe(longest);
		expect(longestWord(words.join('\n'))).toBe(longest);
	});
});

describe('a phrase in columns', () => {
	const phrase = script('ulus-un yeke qural');

	it('keeps each word whole, and the longest column as short as can be', () => {
		expect(columnsOf(phrase, 1).lines).toEqual([phrase]);
		const two = columnsOf(phrase, 2);
		expect(two.lines.join(' ')).toBe(phrase);
		expect(two.lines).toHaveLength(2);
		expect(two.length).toBeLessThan(columnsOf(phrase, 1).length);
		expect(columnsOf(phrase, 9).lines).toEqual(phrase.split(' '));
	});

	it('runs no further than it has to for as many columns as it needs', () => {
		const whole = columnsOf(phrase, 1).length;
		// All of it in one column, where one may run so far.
		expect(evenLength(phrase, whole + 1)).toBeCloseTo(whole, 0);
		// In two, as short as two can be.
		expect(evenLength(phrase, whole - 0.5)).toBeCloseTo(columnsOf(phrase, 2).length, 0);
		// A word longer than the room is not broken.
		expect(evenLength(phrase, 0.5)).toBe(Math.max(...phrase.split(' ').map(lengthOf)));
	});
});
