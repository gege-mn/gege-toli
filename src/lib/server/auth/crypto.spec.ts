import { describe, expect, it } from 'vitest';
import {
	fromBase64Url,
	isToken,
	randomToken,
	safeEqual,
	sha256Hex,
	toBase64Url
} from './crypto.ts';

describe('randomToken', () => {
	it('is 32 random bytes in base64url, different every time', () => {
		const tokens = new Set(Array.from({ length: 200 }, randomToken));
		expect(tokens.size).toBe(200);
		for (const t of tokens) {
			expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
			expect(fromBase64Url(t)).toHaveLength(32);
			expect(isToken(t)).toBe(true);
		}
	});

	it('tells a token from anything else', () => {
		for (const bad of [
			'',
			'abc',
			randomToken() + 'x',
			'a'.repeat(42) + '=',
			'a'.repeat(42) + '+',
			7,
			null
		]) {
			expect(isToken(bad)).toBe(false);
		}
	});
});

describe('base64url', () => {
	it('round-trips every length and byte, without padding', () => {
		for (let n = 0; n < 40; n++) {
			const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n * 11) % 256);
			const text = toBase64Url(bytes);
			expect(text).not.toMatch(/[+/=]/);
			expect(fromBase64Url(text)).toEqual(bytes);
		}
		expect(toBase64Url(Uint8Array.of(0xfb, 0xff))).toBe('-_8');
	});

	it('refuses what is not base64url', () => {
		expect(() => fromBase64Url('ab+c')).toThrow();
		expect(() => fromBase64Url('abcde')).toThrow();
	});
});

describe('sha256Hex', () => {
	it('gives the standard digests in lowercase hex', async () => {
		expect(await sha256Hex('')).toBe(
			'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
		);
		expect(await sha256Hex('abc')).toBe(
			'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
		);
	});
});

describe('safeEqual', () => {
	it('is true only for the same text', () => {
		expect(safeEqual('abc', 'abc')).toBe(true);
		expect(safeEqual('', '')).toBe(true);
		expect(safeEqual('abc', 'abd')).toBe(false);
		expect(safeEqual('abc', 'ab')).toBe(false);
		expect(safeEqual('ab', 'abc')).toBe(false);
		expect(safeEqual('abc', '')).toBe(false);
		expect(safeEqual('', 'abc')).toBe(false);
		expect(safeEqual('aa', 'aaaa')).toBe(false);
	});
});
