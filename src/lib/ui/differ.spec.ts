import { describe, expect, it } from 'vitest';
import { differs, widen } from './differ.ts';

describe('differs', () => {
	it('cuts out the letters that differ', () => {
		expect(differs('naiman-daki', 'naima-daki')).toEqual(['naima', 'n', '-daki']);
		expect(differs('eimü', 'iimü')).toEqual(['', 'e', 'imü']);
	});

	it('leaves nothing between where a letter is only missing', () => {
		expect(differs('aa', 'aaa')).toEqual(['aa', '', '']);
		expect(differs('gal', 'gal')).toEqual(['gal', '', '']);
	});

	it('counts code points, not halves of them', () => {
		expect(differs('\u{1820}\u{1828}', '\u{1820}\u{1829}')).toEqual(['\u{1820}', '\u{1828}', '']);
	});
});

describe('widen', () => {
	const fvs1 = '\u180B';
	const mvs = '\u180E';

	it('keeps a cut that holds a letter drawn', () => {
		expect(widen(['ab', 'c', 'd'])).toEqual(['ab', 'c', 'd']);
	});

	it('takes in the letters on both sides of an invisible difference', () => {
		expect(widen(['ab', fvs1, 'cd'])).toEqual(['a', `b${fvs1}c`, 'd']);
	});

	it('takes in the neighbours where a separator is only missing', () => {
		expect(widen([`ab`, '', `${mvs}cd`])).toEqual(['a', `b${mvs}c`, 'd']);
	});

	it('stops at the ends of the word', () => {
		expect(widen(['', '', 'ab'])).toEqual(['', 'a', 'b']);
		expect(widen(['ab', '', ''])).toEqual(['a', 'b', '']);
	});
});
