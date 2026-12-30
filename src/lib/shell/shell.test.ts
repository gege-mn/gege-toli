import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { givenName, numbered } from '#lib/people.ts';
import { atLeast, type SessionUser } from '#lib/session.ts';
import { renderIn, snippet, strayInvisibles } from '#lib/testing/render.ts';
import ErrorPage from '../../routes/+error.svelte';
import LanguageMenu from './LanguageMenu.svelte';
import LanguageOffer from './LanguageOffer.svelte';
import { locales, localize } from './locale.ts';
import { PARTS, SITE_PAGES } from './nav.ts';
import Shell from './Shell.svelte';

const children = snippet('<p>page</p>');

const person = (over: Partial<SessionUser> = {}): SessionUser => ({
	id: 12,
	role: 'contributor',
	name: {
		bichig: { given: '\u182A\u1820\u1832\u1824', father: '\u182A\u1820\u1837\u1820' },
		cyrillic: { given: 'Бат', father: 'Бар' },
		latin: { given: 'Bat', father: 'Bar' }
	},
	display: 'named',
	ready: true,
	passkeyFresh: false,
	...over
});

const links = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);
const between = (html: string, from: string, to: string) =>
	html.slice(html.indexOf(from), html.indexOf(to));

describe('every page', () => {
	it.each(locales)('has the name, the search and the languages at its head in %s', (locale) => {
		const { body } = renderIn(locale, Shell, { user: null, children });
		const head = between(body, '<header', '<main');
		expect(links(head)[0]).toBe(localize('/', locale));
		expect(head).toContain(`action="${localize('/search', locale)}" method="get"`);
		expect(head.match(/hreflang=/g)).toHaveLength(3);
		expect(body).toContain('<p>page</p>');
		expect(body).toMatch(/<a class="skip[^"]*" href="#main">/);
	});

	it.each(locales)('leads to every part and page from its foot in %s', (locale) => {
		const { body } = renderIn(locale, Shell, { user: null, children });
		const foot = body.slice(body.indexOf('<footer'));
		for (const { path } of [...PARTS, ...SITE_PAGES])
			expect(links(foot), path).toContain(localize(path, locale));
		expect(links(foot)).toContain(localize('/signin', locale));
		expect(links(foot)).toContain('https://github.com/gege-mn/gege-toli');
	});

	it('names at its foot whose the words, the meanings and the counts are', () => {
		const { body } = renderIn('en', Shell, { user: null, children });
		const foot = body.slice(body.indexOf('<footer'));
		for (const credit of [
			'>CC BY 4.0<',
			'>toli.query.mn<',
			'>CC BY-NC-SA 3.0<',
			'>National Statistics Office of Mongolia<',
			'>MIT<'
		])
			expect(foot).toContain(credit);
		// Some of the meanings are people's own.
		const meanings = foot.slice(foot.indexOf('>toli.query.mn<'));
		expect(meanings).toMatch(
			/>CC BY-NC-SA 3\.0<[\s\S]*href="\/en\/contributors"[\s\S]*>CC BY 4\.0</
		);
	});

	it('gives screen readers no bichig, but its Cyrillic', () => {
		const { body } = renderIn('mn-Mong', Shell, { user: null, children });
		const columns = [...body.matchAll(/<span class="[^"]*\bmongol\b[^"]*"([^>]*)>/g)];
		expect(columns.length).toBeGreaterThan(15);
		for (const [span, rest] of columns) expect(rest, span).toContain('aria-hidden="true"');
		expect(strayInvisibles(body)).toEqual([]);
	});

	it('keeps the query in the field on the search page, and the headword on a word', () => {
		const search = renderIn(
			'en',
			Shell,
			{ user: null, children },
			{ path: '/search', routeId: '/search', data: { q: 'гэр' } }
		).body;
		expect(search).toContain('value="гэр"');
		const word = renderIn(
			'en',
			Shell,
			{ user: null, children },
			{ path: '/w/5', routeId: '/w/[id]', data: { word: { cyrillic: ['ном'] } } }
		).body;
		expect(word).toContain('value="ном"');
	});
});

describe('someone signed in', () => {
	it('has a menu that grows with their role, and no link to sign in', () => {
		const as = (role: SessionUser['role']) =>
			renderIn('en', Shell, { user: person({ role }), children }).body;
		const contributor = as('contributor');
		expect(contributor).toContain('href="/en/account"');
		expect(contributor).not.toContain('href="/en/signin"');
		expect(contributor).not.toContain('href="/en/review"');
		expect(contributor).toMatch(/<form method="POST" action="\/en\/signout"/);
		expect(as('reviewer')).toContain('href="/en/review"');
		expect(as('reviewer')).not.toContain('href="/en/admin"');
		for (const role of ['editor', 'owner'] as const) expect(as(role)).toContain('href="/en/admin"');
	});

	it('has a new word at hand on every page, and, who decides, the queue with how many wait', () => {
		for (const locale of locales) {
			const head = (waiting: number | null) =>
				between(
					renderIn(locale, Shell, { user: person({ role: 'reviewer' }), waiting, children }).body,
					'<header',
					'<main'
				);
			const queue = new RegExp(`<a href="${localize('/review', locale)}" aria-label="([^"]*)"`);
			expect(links(head(null)), locale).toContain(localize('/new', locale));
			// The account's menu has it too, in words.
			expect(queue.exec(head(null)), locale).toBeNull();
			expect(queue.exec(head(12))?.[1], locale).toMatch(/: 12$/);
			expect(head(12), locale).toMatch(/>12</);
			expect(head(0), locale).not.toMatch(/>0</);
		}
		// Who has no name yet is asked for that first.
		const unready = renderIn('en', Shell, { user: person({ ready: false }), children }).body;
		expect(unready).not.toContain(`aria-label="${m.shortcuts({}, { locale: 'en' })}"`);
	});

	it('is shown by number if they chose it', () => {
		const user = person({ display: 'numbered' });
		const { body } = renderIn('en', Shell, { user, children });
		expect(body).toContain('№ 12');
		expect(body).not.toContain('Bat');
	});
});

describe('the account', () => {
	it('ranks the roles', () => {
		expect(atLeast('contributor', 'reviewer')).toBe(false);
		expect(atLeast('reviewer', 'reviewer')).toBe(true);
		expect(atLeast('owner', 'editor')).toBe(true);
		expect(atLeast('editor', 'owner')).toBe(false);
	});

	it('names a person in the page script, or the next one they wrote', () => {
		const only = person({ name: { bichig: { given: '\u182A\u1820', family: '\u182A\u1820' } } });
		expect(givenName(person(), 'en')).toBe('Bat');
		expect(givenName(person(), 'mn-MN')).toBe('Бат');
		expect(givenName(only, 'en')).toBeUndefined();
		expect(givenName(only, 'mn-Mong')).toBe('\u182A\u1820');
		expect(givenName(person({ name: null, ready: false }), 'en')).toBeUndefined();
		expect(numbered(7)).toBe('№ 7');
	});
});

describe('the language switch', () => {
	it('link the same page in each, loaded in full', () => {
		const { body } = renderIn('en', LanguageMenu, {}, { path: '/w/5', routeId: '/w/[id]' });
		expect(links(body)).toEqual(['/w/5', '/mn/w/5', '/en/w/5']);
		expect(body).toMatch(/hreflang="en"[^>]*aria-current="true"/);
		expect(body.match(/data-sveltekit-reload/g)).toHaveLength(3);
		expect(body).toContain('aria-label="Mongol bichig"');
		expect(body).toMatch(/<button[^>]*aria-label="Language: English"/);
	});

	it('never link off the site from a doubled slash', () => {
		const { body } = renderIn('en', LanguageMenu, {}, { path: '//evil.com', routeId: null });
		expect(links(body).every((href) => !href.startsWith('//'))).toBe(true);
	});

	it('offers nothing while the page is drawn on the server, the same for every visitor', () => {
		expect(renderIn('mn-Mong', LanguageOffer, {}).body).toBe('');
	});
});

describe('the pages of the shell', () => {
	it('say a page is missing in each language, kept out of search results', () => {
		const expected = {
			'mn-Mong': 'Хуудас олдсонгүй',
			'mn-MN': 'Хуудас олдсонгүй',
			en: 'Page not found'
		} as const;
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = renderIn(
				locale,
				ErrorPage,
				{},
				{ status: 404, routeId: null, error: { message: 'Not Found' } }
			);
			expect(body, locale).toContain(expected[locale]);
			expect(head, locale).toContain('noindex');
		}
		const en = renderIn('en', ErrorPage, {}, { status: 404, routeId: null, path: '/x' });
		expect(en.body).toContain('href="/en"');
		expect(en.head).toContain('<title>Page not found · Gege Toli</title>');
	});

	it('say other errors their own way', () => {
		const { body } = renderIn(
			'en',
			ErrorPage,
			{},
			{ status: 500, routeId: '/', error: { message: 'x' } }
		);
		expect(body).toContain('This page could not be opened');
		expect(body).toContain('Try again in a moment.');
	});

	it('say a forbidden page is not open to the account, not that it failed', () => {
		const status = { status: 403, routeId: '/admin', error: { message: 'x' } };
		const en = renderIn('en', ErrorPage, {}, status);
		expect(en.body).toContain('This page is not open to your account');
		expect(en.body).not.toContain('Try again in a moment.');
		expect(en.head).toContain('<title>This page is not open to your account · Gege Toli</title>');
		expect(renderIn('mn-MN', ErrorPage, {}, status).body).toContain(
			'Энэ хуудсанд эрх тань хүрэхгүй'
		);
	});
});
