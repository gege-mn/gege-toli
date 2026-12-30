import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { ROLES } from '../session';
import { BASES, KINDS, POS, STATUSES } from '../words';
import { GLOSSARY } from './glossary';
import { createHash } from 'node:crypto';
import { lint } from '@gege-mn/gege-linter';
import { BICHIG } from './bichig';
import {
	BICHIG_PAGES,
	linksIn,
	PAGE_NAMES,
	PAGES,
	pageMarkdown,
	placeholders,
	renderBichig,
	renderPage,
	TEXT_LOCALES,
	textLocale,
	type RenderedPage
} from './index';
import { anchor } from './markdown';
import { REASON_CODES, REASONS, reasonsMarkdown } from './reasons';
import { bichigSource, KEEP_CYRILLIC } from './source';
import { SENT_COOKIE } from '../server/account';
import { CHALLENGE_COOKIE, SESSION_COOKIE } from '../server/auth/cookies';
import { FACE_COOKIE } from '#lib/shell/faces.ts';
import { LOCALE_COOKIE } from '../shell/locale';
import { bichigMessages } from '../shell/text';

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
const htmlOf = ({ intro, sections }: RenderedPage) =>
	[intro, ...sections.map(({ html }) => html)].join('\n');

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
			for (const name of [LOCALE_COOKIE, FACE_COOKIE])
				expect(body, locale).toContain(`\`${name}\``);
			expect(body.match(/`(?:__Host-)?toli-[a-z]+`/g)?.length, locale).toBe(8);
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

	it('writes no email address but the dictionary’s own', () => {
		for (const name of PAGE_NAMES) {
			for (const locale of TEXT_LOCALES) {
				const text = Object.values(PAGES[name][locale]).join('\n');
				const found = text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? [];
				expect(new Set(found), `${name} ${locale}`).toEqual(new Set(['toli@gege.mn']));
				expect(text).not.toMatch(/mailto:/i);
			}
		}
	});

	it('never says in "about" where the words came from', () => {
		const forbidden =
			/convert|tool|\bAI\b|import|source|machine|хөрвүүл|хэрэгсэл|хиймэл|эх сурвалж|машин|импорт/i;
		for (const locale of TEXT_LOCALES) expect(PAGES.about[locale].body).not.toMatch(forbidden);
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
		expect(page.intro).toContain('It now holds 53,599 words');
		expect(htmlOf(page)).not.toMatch(/\{\w+\}/);
		expect(() => renderPage('about', 'mn-MN')).toThrow(/words/);
		expect(renderPage('about', 'en', { words: '<b>*1*</b>' }).intro).toContain(
			'&lt;b&gt;*1*&lt;/b&gt;'
		);
	});

	it('lists the rejection reasons in the policy', () => {
		for (const locale of TEXT_LOCALES) {
			const html = htmlOf(renderPage('policy', locale));
			for (const r of REASONS) expect(html).toContain(`<strong>${r.label[locale]}</strong>`);
			expect(pageMarkdown('policy', locale)).toContain(reasonsMarkdown(locale));
		}
	});

	it('renders every page without raw HTML from the text', () => {
		for (const name of PAGE_NAMES) {
			for (const locale of TEXT_LOCALES) {
				const html = htmlOf(renderPage(name, locale, values, { href: (u) => `/en${u}` }));
				expect(html).not.toMatch(/<(?!\/?(?:p|ul|ol|li|strong|em|code|a|blockquote)\b)/);
				expect(html).not.toMatch(/href="\/(?!en\/)/);
			}
		}
	});

	it('gives a section one address in every language, its English heading', () => {
		for (const name of PAGE_NAMES) {
			const ids = renderPage(name, 'en', values).sections.map(({ id }) => id);
			expect(new Set(ids).size, name).toBe(ids.length);
			expect(ids).toEqual(renderPage(name, 'en', values).sections.map((s) => anchor(s.title)));
			expect(renderPage(name, 'mn-MN', values).sections.map(({ id }) => id)).toEqual(ids);
			expect(renderBichig(name, values).sections.map(({ id }) => id)).toEqual(ids);
		}
	});

	it('maps an interface locale to the text to show', () => {
		expect(textLocale('en')).toBe('en');
		expect(textLocale('mn-MN')).toBe('mn-MN');
		expect(textLocale('mn-Mong')).toBe('mn-MN');
	});

	it('maps the bichig site to its own text', () => {
		expect(textLocale('mn-Mong')).toBe('mn-MN');
	});
});

describe('bichig texts', () => {
	it('has a draft of every page, made from the Cyrillic the page has now', () => {
		for (const name of BICHIG_PAGES) {
			const from = createHash('sha256').update(bichigSource(name)).digest('hex').slice(0, 16);
			// When this fails, the Cyrillic changed: run `pnpm run draft:texts` again.
			expect(BICHIG[name].from, name).toBe(from);
		}
	});

	it('is bichig, keeping only the Cyrillic that is Cyrillic by nature', () => {
		for (const name of BICHIG_PAGES) {
			const body = BICHIG[name].body;
			expect(body).toMatch(/[\u1820-\u18AF]/);
			const converted = (KEEP_CYRILLIC[name] ?? []).reduce((b, kept) => b.replace(kept, ''), body);
			expect(converted.match(/[\u0400-\u04FF]+/g), name).toBeNull();
			expect(body).not.toMatch(/[\u1810-\u1819]/);
			expect(body).not.toMatch(/\u202F/);
		}
	});

	it('sets -тай/-тэй apart by MVS, as the interface does, but хэрэгтэй whole, as the dictionary has it', () => {
		const needed = toScript('qereγtei');
		for (const name of BICHIG_PAGES)
			for (const [word] of BICHIG[name].body.matchAll(/[\u180B-\u180F\u1820-\u1842]+/g))
				if (!word.startsWith(needed))
					expect(word, name).not.toMatch(/(?<!\u180E)\u1832[\u1820\u1821]\u1822(?:$|\u180E)/);
		for (const { body } of BICHIG_PAGES.map((name) => BICHIG[name]))
			expect(body).not.toContain(toScript('qereγ-tei'));
		expect(Object.values(bichigMessages).join(' ')).not.toContain(toScript('qereγ-tei'));
	});

	it('passes the linter without errors', () => {
		for (const name of BICHIG_PAGES) {
			const errors = lint(BICHIG[name].body.replace(/\{\w+\}/g, '')).filter(
				(d) => d.severity === 'error'
			);
			expect(errors, name).toEqual([]);
		}
	});

	it('keeps the structure, links and Latin names of the Cyrillic', () => {
		for (const name of BICHIG_PAGES) {
			const cyrillic = renderPage(name, 'mn-MN', values);
			const bichig = renderBichig(name, values);
			expect(bichig.title).toBe(cyrillic.title);
			expect(bichig.sections.map(({ twin }) => twin)).toEqual(
				cyrillic.sections.map(({ title }) => title)
			);
			expect(linksIn(BICHIG[name].body).map((l) => l.url)).toEqual(
				linksIn(bichigSource(name)).map((l) => l.url)
			);
		}
		expect(renderBichig('about', { words: '53,599' }).intro).toContain('53,599');
	});

	it('is read out in Cyrillic, each paragraph, item and link once', () => {
		const shown = /<span aria-hidden="true">([^]*?)<\/span>(?=<span class="vh")/g;
		for (const name of BICHIG_PAGES) {
			const html = htmlOf(renderBichig(name, values));
			for (const [, run] of html.matchAll(shown)) {
				expect(run, name).toMatch(/[\u1820-\u18AF]/);
				expect(run, name).not.toContain('<a ');
			}
			const heard = html
				.replace(shown, '')
				.replace(/<span class="vh" lang="mn-Cyrl">([^]*?)<\/span>/g, '$1')
				.replace(/ style="--long: \d+"/g, '');
			expect(heard, name).toBe(htmlOf(renderPage(name, 'mn-MN', values)));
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
