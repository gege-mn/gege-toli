import { layoutById } from '@gege-mn/typepad';
import { describe, expect, it } from 'vitest';
import { keyboardOf, type Key } from './keyboard';

const latin = (keys: Key[]) => keys.map((key) => key.roman).join('|');
const board = (id: string) => keyboardOf(layoutById(id));

describe('the drawn keyboard', () => {
	it('has each letter where a real keyboard has it', () => {
		expect(board('standard').rows.map(latin)).toEqual([
			'o|w|e|r|t|y|ü|i|ö|p',
			'a|s|d|f|γ g|q k|ǰ|kh|l',
			'z|š|č|u|b|n|m'
		]);
	});

	it('keeps in sight the letters of native words the layout has under Shift, or nowhere', () => {
		expect(latin(board('standard').native)).toBe('ng');
		expect(latin(board('latin').native)).toBe('ö|ü|ng|š');
		expect(latin(board('monkhgal').native)).toBe('u|ö|ng|š');
		expect(board('standard').native[0]).toMatchObject({ text: '\u1829', chord: '⇧N' });
		expect(board('monkhgal').native[0].chord).toBeUndefined();
	});

	it('has the letters of loanwords apart, none twice and none missing', () => {
		expect(latin(board('standard').foreign)).toBe('ē|ḳ|c|h|ž|lh');
		for (const id of ['standard', 'latin', 'monkhgal']) {
			const { rows, native, foreign } = board(id);
			const all = new Set([...rows.flat(), ...native, ...foreign].map((key) => key.text));
			expect(all.size, id).toBe(33);
			expect([...rows.flat(), ...native, ...foreign].every((key) => key.roman !== '')).toBe(true);
		}
	});
});
