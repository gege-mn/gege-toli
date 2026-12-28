import { expect, test } from 'vitest';
import { hyphenated, longestPart } from './hyphen.ts';

const cut = (text: string) => hyphenated(text).replaceAll('\u00AD', '-');

test('a long word is cut between its syllables', () => {
	expect(cut('иймшүүхэн')).toBe('ийм-шүү-хэн');
	expect(cut('халдваргүйжүүлэгч')).toBe('халд-вар-гүй-жүү-лэгч');
	expect(cut('Монголчууд')).toBe('Мон-гол-чууд');
	expect(cut('сургуульд')).toBe('сур-гуульд');
});

test('a word with a hyphen is left to break there, unless a part of it is long', () => {
	expect(cut('Нандин-Эрдэнэ')).toBe('Нандин-Эрдэнэ');
	expect(cut('Эрдэнэ-Очир')).toBe('Эрдэнэ-Очир');
	expect(cut('Мөнх-Жаргалсайхан')).toBe('Мөнх-Жар-гал-сай-хан');
});

test('a line needs room for the longest part of a text', () => {
	expect(longestPart('хар')).toBe(3);
	expect(longestPart('Гэр бүлийн тухай хууль')).toBe(6);
	expect(longestPart('Мөнх-Жаргалсайхан')).toBe(12);
});

test('a short word and what is not Cyrillic stay whole', () => {
	expect(cut('номын')).toBe('номын');
	expect(cut('nomuqan 2026')).toBe('nomuqan 2026');
});
