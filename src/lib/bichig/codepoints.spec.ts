import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { codePoints, describe as label } from './codepoints';

const INVISIBLE = /[\u180A-\u180F\u200B-\u200D\u202F\u2060\uFEFF]/u;

describe('codePoints', () => {
	it('lists letters with their glyph and romanization', () => {
		const list = codePoints(toScript('ger'));
		expect(list.map((c) => [c.hex, c.glyph, c.name])).toEqual([
			['U+182D', 'ᠭ', 'g'],
			['U+1821', 'ᠡ', 'e'],
			['U+1837', 'ᠷ', 'r']
		]);
	});

	it('reads q/k and γ/g by the word’s harmony', () => {
		expect(codePoints(toScript('aγ'))[1]?.name).toBe('γ');
		expect(codePoints(toScript('eg'))[1]?.name).toBe('g');
	});

	it('never puts an invisible character in a glyph', () => {
		const text =
			'ᠨ\u180B\u180C\u180D\u180F\u180Eᠠ\u202F\u200B\u200C\u200D\u2060\uFEFF\u180A \u00A0ᢅ';
		const list = codePoints(text);
		expect(list).toHaveLength([...text].length);
		for (const c of list) {
			if (c.glyph !== null) expect(c.glyph).not.toMatch(INVISIBLE);
			expect(c.name).not.toMatch(INVISIBLE);
			expect(c.hex).toMatch(/^U\+[0-9A-F]{4,6}$/);
		}
		expect(list.filter((c) => c.glyph !== null).map((c) => c.hex)).toEqual(['U+1828', 'U+1820']);
		expect(list.map((c) => c.name).slice(1, 6)).toEqual(['FVS1', 'FVS2', 'FVS3', 'FVS4', 'MVS']);
	});

	it('names the code point it describes', () => {
		const [nnbsp, letter, other] = codePoints('\u202Fᠠ᠐');
		expect(nnbsp && label(nnbsp)).toBe('U+202F NNBSP');
		expect(letter && label(letter)).toBe('U+1820 a');
		expect(other && label(other)).toBe('U+1810');
	});

	it('counts in code points, not UTF-16 units', () => {
		expect(codePoints('\u{1F600}ᠠ').map((c) => c.index)).toEqual([0, 1]);
	});
});
