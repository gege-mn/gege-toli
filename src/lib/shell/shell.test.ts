import { describe, expect, it } from 'vitest';
import { givenName, numbered } from '#lib/people.ts';
import { atLeast, type SessionUser } from '#lib/session.ts';
import { renderIn, snippet } from '#lib/testing/render.ts';
import ErrorPage from '../../routes/+error.svelte';
import HorizontalShell from './HorizontalShell.svelte';
import LanguageMenu from './LanguageMenu.svelte';
import LanguageOffer from './LanguageOffer.svelte';
import { PLACES, placeOf } from './nav.ts';
import VerticalShell from './VerticalShell.svelte';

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

describe('the bichig shell', () => {
	const { body } = renderIn('mn-Mong', VerticalShell, { user: null, children });

	it('stands only the mark and the name in the rail, the bar above the canvas', () => {
		const rail = body.slice(body.indexOf('<div class="rail'), body.indexOf('<div class="body'));
		expect(rail).toContain('aria-label="Нүүр хуудас"');
		expect(links(rail)).toEqual(['/']);
		expect(body).toContain('<header class="top end-only');
		expect(body).toContain('<div class="canvas');
		expect(body).toContain('<main id="main" tabindex="-1"');
		expect(body).toContain('<p>page</p>');
		expect(body.indexOf('class="top')).toBeLessThan(body.indexOf('class="canvas'));
	});

	it('leads to every place from the tool bar, named in Cyrillic, with no tooltip over bichig', () => {
		const tray = body.slice(body.indexOf('<nav class="tray'));
		for (const name of ['Хайх', 'Өөрчлөлт', 'Оролцогчид', 'Татах', 'Тухай']) {
			expect(tray).toContain(`aria-label="${name}"`);
		}
		expect(links(tray)).toEqual(['/', '/changes', '/contributors', '/download', '/about']);
		expect(tray).not.toContain('title=');
		expect(links(body)).toContain('/signin');
		// Screen readers are given no bichig: every bichig word is hidden behind its twin.
		const columns = [...body.matchAll(/<span class="[^"]*\bmongol\b[^"]*"([^>]*)>/g)];
		expect(columns.length).toBeGreaterThan(8);
		for (const [span, rest] of columns) expect(rest, span).toContain('aria-hidden="true"');
	});

	it('ends the canvas with the licences, the code and the rules', () => {
		expect(body).toContain('<footer class="end');
		expect(body).toContain('href="https://creativecommons.org/licenses/by/4.0/"');
		expect(body).toContain('>CC BY 4.0<');
		expect(body).toContain('href="https://github.com/gege-mn/gege-toli/blob/main/LICENSE"');
		expect(body).toContain('href="https://github.com/gege-mn/gege-toli"');
		for (const path of ['/about', '/policy', '/terms', '/privacy'])
			expect(links(body)).toContain(path);
	});

	it('has a skip link to the page', () => {
		expect(body).toMatch(/<a class="skip[^"]*" href="#main">/);
		expect(body).toContain('Агуулга руу очих');
	});
});

describe('the shell across', () => {
	it('puts the brand, the account and the language in a bar, the places at the foot', () => {
		const { body } = renderIn(
			'en',
			HorizontalShell,
			{ user: null, children },
			{ path: '/about', routeId: '/about' }
		);
		expect(body).toContain('<header class="top');
		expect(body).toContain('<nav class="tray');
		expect(body).toContain('aria-label="Main"');
		expect(links(body)).toEqual(
			expect.arrayContaining([
				'/en',
				'/en/changes',
				'/en/contributors',
				'/en/download',
				'/en/about'
			])
		);
		expect(body).toMatch(/href="\/en\/about" aria-current="page"/);
		expect(body).toMatch(/<a class="work[^"]*" href="\/en\/signin"/);
		expect(body).toContain('Sign in');
		expect(body).toContain('<footer class="foot');
		expect(body).toContain('Gege Toli');
		// The bar is the head, the tool bar comes after the page and its foot.
		expect(body.indexOf('<header class="top')).toBeLessThan(body.indexOf('<main'));
		expect(body.indexOf('<footer')).toBeLessThan(body.indexOf('<nav class="tray'));
	});

	it("shows the person's name, never in a box, and a menu that grows with their role", () => {
		const contributor = renderIn('mn-MN', HorizontalShell, { user: person(), children }).body;
		expect(contributor).toContain('aria-label="Бүртгэл: Бат"');
		expect(contributor).toContain('href="/mn/account"');
		expect(contributor).not.toContain('href="/mn/review"');
		expect(contributor).not.toContain('href="/mn/admin"');
		expect(contributor).toMatch(/<form method="POST" action="\/mn\/signout"/);
		expect(contributor).toContain('Гарах');

		const reviewer = renderIn('en', HorizontalShell, {
			user: person({ role: 'reviewer' }),
			children
		}).body;
		expect(reviewer).toContain('>Bat<');
		expect(reviewer).toContain('href="/en/review"');
		expect(reviewer).not.toContain('href="/en/admin"');

		for (const role of ['editor', 'owner'] as const) {
			const html = renderIn('en', HorizontalShell, { user: person({ role }), children }).body;
			expect(html).toContain('href="/en/review"');
			expect(html).toContain('href="/en/admin"');
		}
	});

	it('shows a person who chose it by their number only', () => {
		const { body } = renderIn('en', HorizontalShell, {
			user: person({ display: 'numbered' }),
			children
		});
		expect(body).toContain('№ 12');
		expect(body).not.toContain('Bat');
		const v = renderIn('mn-Mong', VerticalShell, {
			user: person({ display: 'numbered' }),
			children
		}).body;
		expect(v).toContain('aria-label="Бүртгэл: № 12"');
	});

	it('shows the bichig name in the menu on the bichig site, read out in Cyrillic', () => {
		const { body } = renderIn('mn-Mong', VerticalShell, { user: person(), children });
		expect(body).toContain('ᠪᠠᠲᠤ');
		expect(body).toContain('aria-label="Бүртгэл: Бат"');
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

describe('the places of the site', () => {
	it('each own their routes', () => {
		expect(PLACES.map((place) => place.id)).toEqual([
			'search',
			'changes',
			'contributors',
			'download',
			'about'
		]);
		const of = (id: string | null) => placeOf(id)?.id;
		expect(of('/')).toBe('search');
		expect(of('/search')).toBe('search');
		expect(of('/w/[id]')).toBe('search');
		expect(of('/w/[id]/history')).toBe('search');
		expect(of('/s/[spelling]')).toBe('search');
		expect(of('/suggestions/[n]')).toBe('changes');
		expect(of('/review')).toBe('changes');
		expect(of('/log/[n]')).toBe('changes');
		expect(of('/contributors')).toBe('contributors');
		expect(of('/u/[n]')).toBe('contributors');
		expect(of('/download')).toBe('download');
		expect(of('/policy')).toBe('about');
		expect(of('/signin')).toBeUndefined();
		expect(of('/account')).toBeUndefined();
		expect(of(null)).toBeUndefined();
	});
});

describe('the language switch', () => {
	it('links the same page in every language, loaded in full', () => {
		const { body } = renderIn('en', LanguageMenu, {}, { path: '/w/5', routeId: '/w/[id]' });
		expect(body).toMatch(/href="\/w\/5" hreflang="mn-Mong"[^>]*aria-label="Mongol bichig"/);
		expect(body).toContain('href="/mn/w/5" hreflang="mn-MN"');
		expect(body).toMatch(/href="\/en\/w\/5" hreflang="en"[^>]*aria-current="true"/);
		expect(body.match(/data-sveltekit-reload/g)).toHaveLength(3);
		expect(body).toContain('aria-label="Language: English"');
		// Short codes only, the same in every language.
		expect(body).toMatch(/>\s*EN\s*</);
		expect(body).toMatch(/>\s*MN\s*</);
		expect(body).not.toContain('>English<');
	});

	it('never links off the site from a doubled slash', () => {
		const { body } = renderIn('en', LanguageMenu, {}, { path: '//evil.com', routeId: null });
		expect(links(body).every((href) => !href.startsWith('//'))).toBe(true);
	});

	it('is named in Cyrillic on the bichig site', () => {
		const { body } = renderIn('mn-Mong', LanguageMenu, {});
		expect(body).toContain('aria-label="Хэл: Монгол бичиг"');
		expect(body).toContain('\u182E\u1823');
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
			expect(body, locale).toContain('404');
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
