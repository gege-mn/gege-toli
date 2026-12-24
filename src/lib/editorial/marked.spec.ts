import { describe, expect, it } from 'vitest';
import { toScript } from '#lib/bichig/roman.ts';
import { marked, parted } from './marked.ts';

const JOIN = '&#x200D;';
const span = (html: string) => `<span class="differs">${html}</span>`;

describe('where two spellings part', () => {
	it('marks nothing in the same spelling', () => {
		expect(marked('ᠭᠡᠷ', 'ᠭᠡᠷ').lines).toEqual(['ᠭᠡᠷ']);
	});

	it('marks the letters in both, joined on as they stand in the word', () => {
		const [was, now] = [toScript('abtaγ'), toScript('abdaγ')];
		expect(marked(was, now).lines).toEqual([`ᠠᠪ${JOIN}${span(`${JOIN}ᠲ${JOIN}`)}${JOIN}ᠠᠭ`]);
		expect(marked(now, was).lines).toEqual([`ᠠᠪ${JOIN}${span(`${JOIN}ᠳ${JOIN}`)}${JOIN}ᠠᠭ`]);
	});

	it('joins nothing across a hyphen, a space or a vowel separator', () => {
		expect(marked('ᠠ-ᠪ', 'ᠠ-ᠮ').lines).toEqual([`ᠠ᠆${span('ᠪ')}`]);
		expect(marked('ᠠ ᠪᠠ', 'ᠠ ᠮᠠ').lines).toEqual([`ᠠ ${span(`ᠪ${JOIN}`)}${JOIN}ᠠ`]);
		expect(marked('ᠠ\u180Eᠠ', 'ᠠ\u180Eᠡ').lines).toEqual([`ᠠ&#x180E;${span('ᠠ')}`]);
	});

	it('keeps a letter with its selector', () => {
		expect(parted('ᠨ\u180Bᠠ', 'ᠮ\u180Bᠠ')).toEqual(['', 'ᠨ\u180B', 'ᠠ']);
		expect(parted('ᠪᠨ\u180Bᠠ', 'ᠪᠨᠡ')).toEqual(['ᠪ', 'ᠨ\u180Bᠠ', '']);
	});

	it('marks a phrase column by column', () => {
		const { lines } = marked('ᠠᠠᠠ ᠪᠪᠪ', 'ᠠᠠᠠ ᠪᠮᠪ', 2);
		expect(lines).toEqual(['ᠠᠠᠠ', `ᠪ${JOIN}${span(`${JOIN}ᠪ${JOIN}`)}${JOIN}ᠪ`]);
		expect(marked('ᠠᠠᠠ ᠪᠪᠪ', 'ᠮᠮᠮ ᠮᠮᠮ', 2).lines).toEqual([span('ᠠᠠᠠ'), span('ᠪᠪᠪ')]);
	});
});
