import { describe, expect, it } from 'vitest';
import { nextStop } from './caret.ts';

describe('nextStop', () => {
	it('goes a letter on and back, and no further than the text', () => {
		expect(nextStop('гэр', 0, true)).toBe(1);
		expect(nextStop('гэр', 3, true)).toBe(3);
		expect(nextStop('гэр', 2, false)).toBe(1);
		expect(nextStop('гэр', 0, false)).toBe(0);
	});

	it('keeps a letter and its selector together', () => {
		const text = '\u1830\u1820\u1836\u180B\u1822';
		expect(nextStop(text, 2, true)).toBe(4);
		expect(nextStop(text, 4, false)).toBe(2);
	});
});
