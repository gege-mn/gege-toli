import { lint } from '@gege-mn/gege-linter';
import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { reroute } from '../../hooks.ts';
import {
	delocalize,
	isUnlocalized,
	isVertical,
	localeCookie,
	localeOfPath,
	locales,
	localize,
	PREFIX,
	preferred,
	rememberedIn,
	SHORT
} from './locale.ts';

const rerouted = (path: string) => reroute({ url: new URL('https://toli.gege.mn' + path), fetch });

describe('the address of each language', () => {
	it('is the root for bichig and a short prefix for the others', () => {
		expect(PREFIX).toEqual({ 'mn-Mong': '', 'mn-MN': '/mn', en: '/en' });
		for (const path of ['/', '/w/5', '/w/5/history', '/search?q=bat']) {
			expect(localize(path, 'mn-Mong')).toBe(path);
		}
		expect(localize('/', 'en')).toBe('/en');
		expect(localize('/w/5', 'mn-MN')).toBe('/mn/w/5');
		expect(localize('/search?q=bat', 'en')).toBe('/en/search?q=bat');
		expect(localize('/?q=1', 'mn-MN')).toBe('/mn?q=1');
		expect(localize('/#main', 'en')).toBe('/en#main');
	});

	it('reads the language back, and the route under it', () => {
		for (const locale of locales) {
			for (const path of ['/', '/w/5', '/s/%D0%B1%D0%B0']) {
				const there = localize(path, locale);
				expect(localeOfPath(there)).toBe(locale);
				expect(delocalize(there)).toBe(path);
			}
		}
	});

	it('takes no prefix for a word that begins like one', () => {
		expect(localeOfPath('/english')).toBe('mn-Mong');
		expect(localeOfPath('/mnemonic')).toBe('mn-Mong');
		expect(localeOfPath('/w/en')).toBe('mn-Mong');
		expect(delocalize('/english')).toBe('/english');
	});

	it('never leaves an address that a link reads as another host', () => {
		expect(delocalize('/en//evil.com')).toBe('/evil.com');
		expect(delocalize('//evil.com')).toBe('/evil.com');
		expect(localize(delocalize('/mn//evil.com'), 'en')).toBe('/en/evil.com');
	});

	it('leaves the files that are the same in every language as they are', () => {
		for (const path of [
			'/data/head.json',
			'/data/words/a.jsonl',
			'/dl/manifest.json',
			'/sitemap.xml',
			'/robots.txt'
		]) {
			expect(isUnlocalized(path)).toBe(true);
			expect(localize(path, 'en')).toBe(path);
		}
		expect(isUnlocalized('/download')).toBe(false);
		expect(isUnlocalized('/database')).toBe(false);
	});

	it('is vertical in bichig only', () => {
		expect(locales.filter((locale) => isVertical(locale))).toEqual(['mn-Mong']);
	});
});

describe('the route of an address', () => {
	it('is the address without its language', () => {
		expect(rerouted('/en/w/5')).toBe('/w/5');
		expect(rerouted('/mn/suggestions/3')).toBe('/suggestions/3');
		expect(rerouted('/en')).toBe('/');
		expect(rerouted('/mn/')).toBe('/');
	});

	it('is left alone for bichig', () => {
		expect(rerouted('/w/5')).toBeUndefined();
		expect(rerouted('/')).toBeUndefined();
		expect(rerouted('/english')).toBeUndefined();
	});

	it('is nowhere for a file under a prefix, which has one address only', () => {
		for (const path of ['/en/data/head.json', '/mn/dl/x.gz', '/en/sitemap.xml', '/mn/robots.txt']) {
			expect(rerouted(path)).toBe('/__nowhere');
		}
	});
});

describe('what a browser is offered', () => {
	it('is the first of its languages that is one of ours', () => {
		expect(preferred(['en-US', 'mn'])).toBe('en');
		expect(preferred(['de', 'mn-MN'])).toBe('mn-MN');
		expect(preferred(['mn'])).toBe('mn-MN');
		expect(preferred(['ru', 'en-GB'])).toBe('en');
	});

	it('is nothing for a browser that prefers bichig, or none of ours', () => {
		expect(preferred(['mn-Mong', 'en'])).toBeUndefined();
		expect(preferred(['mn-Mong-CN'])).toBeUndefined();
		expect(preferred(['de', 'ko'])).toBeUndefined();
		expect(preferred([])).toBeUndefined();
	});
});

describe('the remembered language', () => {
	it('is a cookie for a year, readable back from a cookie header', () => {
		const cookie = localeCookie('en', true);
		expect(cookie).toBe('toli-locale=en; path=/; max-age=31536000; samesite=lax; secure');
		expect(localeCookie('mn-MN', false)).not.toContain('secure');
		expect(rememberedIn('a=1; toli-locale=mn-MN; b=2')).toBe('mn-MN');
		expect(rememberedIn('toli-locale=fr')).toBeUndefined();
		expect(rememberedIn('')).toBeUndefined();
	});
});

describe('the short names of the language switch', () => {
	it('are one for each language, and bichig is mo in the script', () => {
		expect(Object.keys(SHORT).sort()).toEqual([...locales].sort());
		expect([...SHORT['mn-Mong']].map((char) => char.codePointAt(0))).toEqual([0x182e, 0x1823]);
		expect(SHORT['mn-Mong']).toBe(toScript('mo'));
		expect(lint(SHORT['mn-Mong'])).toEqual([]);
	});
});
