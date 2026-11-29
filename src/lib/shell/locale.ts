// The three languages of the site, and where each one lives.
//
// Bichig (`mn-Mong`) is at the root, with no prefix; Cyrillic Mongolian and
// English live under `/mn` and `/en`. The mode follows the language: bichig is
// the vertical site (the canvas that scrolls sideways), the others are
// horizontal.
//
// Paraglide is told the locale by a strategy of our own, read from this
// prefix, rather than by its `url` strategy, whose URL patterns would put
// `/mn-MN/` in the addresses or bring a URLPattern polyfill into every page.

import {
	baseLocale,
	defineCustomClientStrategy,
	defineCustomServerStrategy,
	getLocale,
	isLocale,
	locales,
	type Locale
} from '#lib/paraglide/runtime.js';

export { baseLocale, getLocale, isLocale, locales, type Locale };

/** The first part of the address of each language; none for bichig. */
export const PREFIX: Readonly<Record<Locale, string>> = {
	'mn-Mong': '',
	'mn-MN': '/mn',
	en: '/en'
};

/**
 * How the language switch names each language: a short code, the same in
 * every language. Bichig's is mo, the first syllable of mongγul, in the
 * script. The full name (`languageName`) is the accessible name.
 */
export const SHORT: Readonly<Record<Locale, string>> = {
	'mn-Mong': '\u182E\u1823',
	'mn-MN': 'MN',
	en: 'EN'
};

/** Open Graph wants language and territory. */
export const OG_LOCALE: Readonly<Record<Locale, string>> = {
	'mn-Mong': 'mn_MN',
	'mn-MN': 'mn_MN',
	en: 'en_US'
};

/** The language a visitor chose in the menu or the offer, remembered for a year. */
export const LOCALE_COOKIE = 'toli-locale';
const YEAR = 60 * 60 * 24 * 365;

/** The language screen readers are given for bichig: few voice the script. */
export const SPOKEN: Locale = 'mn-MN';

/** True for the vertical site, the canvas that scrolls sideways. */
export const isVertical = (locale: Locale = getLocale()) => locale === 'mn-Mong';

/** True for the site in Mongolian script. */
export const isBichig = (locale: Locale = getLocale()) => locale === 'mn-Mong';

/**
 * Addresses that are files, not pages, and the same in every language: the
 * nightly export, the snapshots, the share cards, the sitemap and robots.txt.
 */
export const isUnlocalized = (path: string) =>
	/^\/(data|dl|api|og)(\/|$)/.test(path) ||
	path === '/sitemap.xml' ||
	path === '/robots.txt' ||
	path === '/changes.atom';

const prefixed = (pathname: string, prefix: string) =>
	prefix !== '' && (pathname === prefix || pathname.startsWith(prefix + '/'));

/** The language of an address, from its first part. */
export function localeOfPath(pathname: string): Locale {
	for (const locale of locales) if (prefixed(pathname, PREFIX[locale])) return locale;
	return baseLocale;
}

/** The address without its language: the route it is. */
export function delocalize(pathname: string): string {
	const prefix = PREFIX[localeOfPath(pathname)];
	// `/en//evil.com` would leave `//evil.com`, which a link reads as another host.
	return '/' + pathname.slice(prefix.length).replace(/^\/+/, '');
}

/**
 * The address of a route in a language: `path` is the route's own address,
 * from the root and perhaps with a query or a hash, as bichig has it.
 */
export function localize(path: string, locale: Locale = getLocale()): string {
	const prefix = PREFIX[locale];
	if (!prefix || isUnlocalized(path.replace(/[?#].*$/, ''))) return path;
	if (path === '/') return prefix;
	if (path.startsWith('/?') || path.startsWith('/#')) return prefix + path.slice(1);
	return prefix + path;
}

/** A route in the language of the address a request came to: where a server sends it next. */
export const localizeAt = (url: URL, path: string) => localize(path, localeOfPath(url.pathname));

/**
 * Which of the other languages a browser asks for first, if any: the first of
 * its languages that is one of ours decides, so a browser that prefers bichig,
 * or none of ours, is offered nothing.
 */
export function preferred(languages: readonly string[]): Locale | undefined {
	for (const tag of languages) {
		const lower = tag.toLowerCase();
		if (lower === 'mn-mong' || lower.startsWith('mn-mong-')) return undefined;
		const [language] = lower.split('-');
		if (language === 'mn') return 'mn-MN';
		if (language === 'en') return 'en';
	}
	return undefined;
}

/** The cookie that remembers a language (written in the browser; the server only reads it). */
export function localeCookie(locale: Locale, secure: boolean): string {
	return `${LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax${secure ? '; secure' : ''}`;
}

/** Remembers the visitor's language. */
export function remember(locale: Locale): void {
	document.cookie = localeCookie(locale, location.protocol === 'https:');
}

/** The language a cookie header remembers, if any. */
export function rememberedIn(cookies: string): Locale | undefined {
	const value = cookies
		.split(/;\s*/)
		.find((part) => part.startsWith(LOCALE_COOKIE + '='))
		?.slice(LOCALE_COOKIE.length + 1);
	return isLocale(value) ? value : undefined;
}

/** The language the visitor chose, if they ever did (browser only). */
export const remembered = (): Locale | undefined => rememberedIn(document.cookie);

defineCustomServerStrategy('custom-prefix', {
	getLocale: (request) => (request ? localeOfPath(new URL(request.url).pathname) : undefined)
});

defineCustomClientStrategy('custom-prefix', {
	// Also asked on the server outside a request (tests, the build), where
	// there is no address: the base locale then.
	getLocale: () => (typeof location === 'undefined' ? undefined : localeOfPath(location.pathname)),
	// The language changes only by going to another address.
	setLocale: () => {}
});
