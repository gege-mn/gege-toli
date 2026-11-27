import { describe, expect, it } from 'vitest';
import { isJsonFromSite, isSameOrigin } from './csrf.ts';
import { normalizeEmail } from './email.ts';

const SITE = 'https://toli.gege.mn';
const post = (headers: Record<string, string>) =>
	new Request(`${SITE}/account/passkeys`, { method: 'POST', headers });

describe('isSameOrigin', () => {
	it('takes the Origin header, or Sec-Fetch-Site when there is none', () => {
		expect(isSameOrigin(post({ origin: SITE }), SITE)).toBe(true);
		expect(isSameOrigin(post({ origin: 'https://evil.example' }), SITE)).toBe(false);
		expect(isSameOrigin(post({ origin: 'null' }), SITE)).toBe(false);
		expect(isSameOrigin(post({ 'sec-fetch-site': 'same-origin' }), SITE)).toBe(true);
		expect(isSameOrigin(post({ 'sec-fetch-site': 'cross-site' }), SITE)).toBe(false);
		expect(isSameOrigin(post({}), SITE)).toBe(false);
	});

	it('takes only JSON for the passkey endpoints', () => {
		const json = { origin: SITE, 'content-type': 'application/json' };
		expect(isJsonFromSite(post(json), SITE)).toBe(true);
		expect(
			isJsonFromSite(post({ ...json, 'content-type': 'application/json; charset=utf-8' }), SITE)
		).toBe(true);
		expect(isJsonFromSite(post({ ...json, 'content-type': 'text/plain' }), SITE)).toBe(false);
		expect(isJsonFromSite(post({ ...json, origin: 'https://evil.example' }), SITE)).toBe(false);
	});
});

describe('normalizeEmail', () => {
	it('lowercases and trims, and refuses what cannot be an address', () => {
		expect(normalizeEmail('  Bayar@Example.MN ')).toBe('bayar@example.mn');
		expect(normalizeEmail('a.b+c@mail.example.com')).toBe('a.b+c@mail.example.com');
		for (const bad of [
			null,
			5,
			'',
			'a',
			'a@b',
			'@b.c',
			'a@.c',
			'a@b.',
			'a@@b.c',
			'a\n@b.c',
			'a@b.c\u0000'
		]) {
			expect(normalizeEmail(bad)).toBeNull();
		}
		expect(normalizeEmail(`${'a'.repeat(242)}@example.com`)).toBe(`${'a'.repeat(242)}@example.com`);
		expect(normalizeEmail(`${'a'.repeat(243)}@example.com`)).toBeNull();
	});
});
