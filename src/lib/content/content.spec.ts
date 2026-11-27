import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { ROLES } from '../session';
import { BASES, KINDS, POS, STATUSES } from '../words';
import { GLOSSARY } from './glossary';
import {
	aboutBichig,
	linksIn,
	PAGE_NAMES,
	PAGES,
	pageMarkdown,
	placeholders,
	renderPage,
	TEXT_LOCALES,
	textLocale
} from './index';
import { REASON_CODES, REASONS, reasonsMarkdown } from './reasons';
import { SENT_COOKIE } from '../server/account';
import { CHALLENGE_COOKIE, SESSION_COOKIE } from '../server/auth/cookies';
import { LOCALE_COOKIE } from '../shell/locale';

const ROUTES = [
	'/',
	'/search',
	'/suggestions',
	'/changes',
	'/log',
	'/contributors',
	'/download',
	'/about',
	'/policy',
	'/terms',
	'/privacy',
	'/signin',
	'/new',
	'/account'
];

const CYRILLIC = /[а-яёөү]/i;
const values = { words: '53 599' };

// Every word of a romanized phrase must turn into script.
const romanizes = (roman: string) =>
	roman
		.split(' ')
		.map((w) => w.replace(/[.,?:]+$/, ''))
		.every((w) => {
			try {
				return toScript(w).length > 0;
			} catch {
				return false;
			}
		});

describe('the privacy page', () => {
	it('names every cookie the site sets, as deployed and in development', () => {
		for (const locale of TEXT_LOCALES) {
			const body = PAGES.privacy[locale].body;
			for (const name of [SESSION_COOKIE, SENT_COOKIE, CHALLENGE_COOKIE]) {
				expect(body, `${locale} ${name}`).toContain(`\`__Host-${name}\` (\`${name}\`)`);
			}
			expect(body, locale).toContain(`\`${LOCALE_COOKIE}\``);
			expect(body.match(/`(?:__Host-)?toli-[a-z]+`/g)?.length, locale).toBe(7);
		}
	});
});

describe('pages', () => {
	it.each(PAGE_NAMES)('%s exists in both languages, with the same placeholders', (name) => {
		for (const locale of TEXT_LOCALES) {
			const page = PAGES[name][locale];
			expect(page.title.trim()).not.toBe('');
			expect(page.description.trim()).not.toBe('');
			expect(page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(page.body.trim().length).toBeGreaterThan(200);
			expect(page.body, 'the route shows the title').not.toMatch(/^# /m);
		}
		expect(placeholders(PAGES[name].en.body)).toEqual(placeholders(PAGES[name]['mn-MN'].body));
		expect(PAGES[name]['mn-MN'].body).toMatch(CYRILLIC);
	});

	it('pairs every Mongolian section with an English one', () => {
		for (const name of PAGE_NAMES) {
			const count = (locale: (typeof TEXT_LOCALES)[number]) =>
				PAGES[name][locale].body.match(/^#{2,} /gm)?.length ?? 0;
			expect(count('mn-MN'), name).toBe(count('en'));
		}
	});

	it('links only to pages of the site and to http(s) addresses', () => {
		for (const name of PAGE_NAMES) {
			for (const locale of TEXT_LOCALES) {
				for (const { url, safe } of linksIn(pageMarkdown(name, locale, values))) {
					expect(safe, url).toBe(true);
					if (url.startsWith('/')) expect(ROUTES, `${name} ${locale}`).toContain(url);
					else expect(url).toMatch(/^https:\/\//);
				}
			}
		}
	});

	it('writes no email address', () => {
		for (const name of PAGE_NAMES) {
			for (const locale of TEXT_LOCALES) {
				const text = JSON.stringify(PAGES[name][locale]);
				expect(text).not.toMatch(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
				expect(text).not.toMatch(/mailto:/i);
			}
		}
	});

	it('never says in "about" where the words came from', () => {
		const forbidden =
			/convert|tool|\bAI\b|import|source|machine|хөрвүүл|хэрэгсэл|хиймэл|эх сурвалж|машин|импорт/i;
		for (const locale of TEXT_LOCALES) expect(PAGES.about[locale].body).not.toMatch(forbidden);
		for (const s of aboutBichig) expect(s.cyrillic).not.toMatch(forbidden);
	});

	it('gives the credit line and the licence in about and terms', () => {
		for (const name of ['about', 'terms'] as const) {
			for (const locale of TEXT_LOCALES) {
				expect(PAGES[name][locale].body).toContain('Gege Toli contributors');
				expect(PAGES[name][locale].body).toContain('CC BY 4.0');
			}
		}
	});

	it('fills placeholders, and refuses to render one left empty', () => {
		const page = renderPage('about', 'en', { words: '53,599' });
		expect(page.title).toBe('About Gege Toli');
		expect(page.html).toContain('It holds 53,599 words');
		expect(page.html).not.toMatch(/\{\w+\}/);
		expect(() => renderPage('about', 'mn-MN')).toThrow(/words/);
		expect(renderPage('about', 'en', { words: '<b>*1*</b>' }).html).toContain(
			'&lt;b&gt;*1*&lt;/b&gt;'
		);
	});

	it('lists the rejection reasons in the policy', () => {
		for (const locale of TEXT_LOCALES) {
			const html = renderPage('policy', locale).html;
			for (const r of REASONS) expect(html).toContain(`<strong>${r.label[locale]}</strong>`);
			expect(pageMarkdown('policy', locale)).toContain(reasonsMarkdown(locale));
		}
	});

	it('renders every page without raw HTML from the text', () => {
		for (const name of PAGE_NAMES) {
			for (const locale of TEXT_LOCALES) {
				const { html } = renderPage(name, locale, values, { href: (u) => `/en${u}` });
				expect(html).not.toMatch(/<(?!\/?(?:h[2-6]|p|ul|ol|li|strong|em|code|a|blockquote|hr)\b)/);
				expect(html).not.toMatch(/href="\/(?!en\/)/);
			}
		}
	});

	it('maps an interface locale to the text to show', () => {
		expect(textLocale('en')).toBe('en');
		expect(textLocale('mn-MN')).toBe('mn-MN');
		expect(textLocale('mn-Mong')).toBe('mn-MN');
	});

	it('keeps the bichig summary short, and every word of it spellable', () => {
		expect(aboutBichig.length).toBeGreaterThanOrEqual(3);
		expect(aboutBichig.length).toBeLessThanOrEqual(5);
		for (const s of aboutBichig) {
			expect(s.cyrillic).toMatch(CYRILLIC);
			expect(romanizes(s.roman), s.roman).toBe(true);
		}
	});
});

describe('reasons', () => {
	it('has unique codes, in the order of REASON_CODES', () => {
		const codes = REASONS.map((r) => r.code);
		expect(new Set(codes).size).toBe(codes.length);
		expect(codes).toEqual([...REASON_CODES]);
	});

	it('lets a reviewer reject only spam and duplicates', () => {
		expect(REASONS.filter((r) => r.reviewer).map((r) => r.code)).toEqual(['duplicate', 'spam']);
	});

	it('labels and explains every reason in both languages', () => {
		for (const r of REASONS) {
			for (const locale of TEXT_LOCALES) {
				expect(r.label[locale].trim(), r.code).not.toBe('');
				expect(r.meaning[locale].trim(), r.code).not.toBe('');
			}
			expect(r.label['mn-MN']).toMatch(CYRILLIC);
			expect(romanizes(r.roman), r.roman).toBe(true);
		}
	});
});

describe('glossary', () => {
	const lists = { status: STATUSES, basis: BASES, role: ROLES, kind: KINDS, pos: POS };

	it('has a term for every status, basis, role, kind and part of speech', () => {
		for (const [group, list] of Object.entries(lists)) {
			expect(Object.keys(GLOSSARY[group as keyof typeof GLOSSARY]).sort(), group).toEqual(
				[...list].sort()
			);
		}
	});

	it('labels and explains every term in both languages, with a spellable bichig draft', () => {
		for (const group of Object.values(GLOSSARY)) {
			for (const [key, t] of Object.entries(group)) {
				for (const locale of TEXT_LOCALES) {
					expect(t.label[locale].trim(), key).not.toBe('');
					expect(t.meaning[locale].trim(), key).not.toBe('');
				}
				expect(t.label['mn-MN']).toMatch(CYRILLIC);
				expect(romanizes(t.roman), `${key}: ${t.roman}`).toBe(true);
			}
		}
	});

	it('gives each group distinct labels', () => {
		for (const [name, group] of Object.entries(GLOSSARY)) {
			for (const locale of TEXT_LOCALES) {
				const labels = Object.values(group).map((t) => t.label[locale]);
				expect(new Set(labels).size, `${name} ${locale}`).toBe(labels.length);
			}
		}
	});
});
