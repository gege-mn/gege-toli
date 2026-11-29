import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { freshDb } from '#lib/server/test/db.ts';
import { seedPeople } from '#lib/server/test/people.ts';
import HorizontalShell from '#lib/shell/HorizontalShell.svelte';
import VerticalShell from '#lib/shell/VerticalShell.svelte';
import { renderIn, snippet } from '#lib/testing/render.ts';
import { formatDate } from '#lib/ui/format.ts';
import { scriptHtml } from '#lib/ui/html.ts';
import { load as aboutLoad } from '../../routes/about/+page.server.ts';
import About from '../../routes/about/+page.svelte';
import { load as policyLoad } from '../../routes/policy/+page.server.ts';
import Policy from '../../routes/policy/+page.svelte';
import { load as privacyLoad } from '../../routes/privacy/+page.server.ts';
import Privacy from '../../routes/privacy/+page.svelte';
import { load as termsLoad } from '../../routes/terms/+page.server.ts';
import Terms from '../../routes/terms/+page.svelte';
import { pageEvent, props } from '#lib/server/test/page.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;
const ROUTES = join(import.meta.dirname, '../../routes');

async function about(locale: (typeof LOCALES)[number]) {
	const { event, headers } = pageEvent('/about', { locale, db });
	const data = await aboutLoad(event);
	return { data, headers, ...renderIn(locale, About, props(data), { path: '/about' }) };
}

describe('/about', () => {
	it('fills in the live count of words, and keeps its links in the page’s language', async () => {
		const { data, headers } = await about('en');
		// The fixture holds five entries, none rejected.
		expect(data.words).toBe(5);
		expect(data.text.html).toContain('It holds 5 words');
		expect(data.text.html).toContain('href="/en/signin"');
		expect(data.text.html).not.toMatch(/href="\/(?!en\/)/);
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);

		const mn = await about('mn-MN');
		expect(mn.data.text.html).toContain('Одоогоор 5 үгтэй');
		expect(mn.data.text.html).toContain('href="/mn/signin"');
		// The bichig site reads the Cyrillic, and links within itself.
		const v = await about('mn-Mong');
		expect(v.data.text.title).toBe('Гэгэ толийн тухай');
		expect(v.data.text.html).toContain('href="/signin"');
	});

	it('reads across in English and Cyrillic, with the day it changed', async () => {
		const en = await about('en');
		expect(en.body).toContain('<h1');
		expect(en.body).toContain('About Gege Toli</h1>');
		expect(en.body).toContain('Last updated Nov 28, 2026');
		expect(en.body).toContain('<time datetime="2026-11-28">');
		expect(en.body).not.toContain('upright');
		expect(en.head).toContain('<title>About Gege Toli · Gege Toli</title>');
		expect(en.head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/about"/>');

		const mn = await about('mn-MN');
		expect(mn.body).toContain('Гэгэ толийн тухай</h1>');
		expect(mn.body).toContain('Шинэчилсэн 2026.11.28');
	});

	it('gives the bichig site the whole text in the script, with the live count and its Cyrillic for screen readers', async () => {
		const { body, head } = await about('mn-Mong');
		expect(body).toContain(scriptHtml(m.info_aboutTitle({}, { locale: 'mn-Mong' })));
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Гэгэ толийн тухай</span>');
		expect(body).toMatch(/class="prose columns mongol[^"]*" aria-hidden="true"/);
		// The bichig text, its count in Latin digits, and the Cyrillic it was drafted from.
		expect(body).toContain('\u182D\u1821\u182D\u1821 \u1832\u1823\u182F\u1822');
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body).toContain(scriptHtml(formatDate('2026-11-28', 'mn-Mong')));
		expect(body).toMatch(/<div class="vh" lang="mn-Cyrl">.*Одоогоор 5 үгтэй/s);
		expect(body).toContain('href="/download"');
		expect(body).not.toContain('upright');
		expect(head).toContain('<title>Гэгэ толийн тухай · Гэгэ толь</title>');
		expect(body + head).not.toMatch(RAW_INVISIBLE);
	});

	it('shows the same live count in every language', async () => {
		for (const locale of LOCALES) {
			const { body } = await about(locale);
			const said = {
				en: 'It holds 5 words',
				'mn-MN': 'Одоогоор 5 үгтэй',
				'mn-Mong': /[\u1820-\u1842] 5 [\u1820-\u1842]/
			};
			expect(body, locale).toMatch(said[locale]);
		}
	});
});

const TEXTS = [
	{ path: '/policy', load: policyLoad, Page: Policy, toc: true, en: 'Editorial policy' },
	{ path: '/terms', load: termsLoad, Page: Terms, toc: true, en: 'Terms of contribution and use' },
	{ path: '/privacy', load: privacyLoad, Page: Privacy, toc: false, en: 'Privacy' }
] as const;

describe.each(TEXTS)('$path', ({ path, load, Page, toc, en }) => {
	const render = (locale: (typeof LOCALES)[number]) => {
		const { event, headers } = pageEvent(path, { locale });
		const data = load(event);
		return { data, headers, ...renderIn(locale, Page, props(data), { path }) };
	};

	it('renders its text in every language, cached for an hour', () => {
		for (const locale of LOCALES) {
			const { data, body, head, headers } = render(locale);
			expect(body).toContain(data.text.html);
			expect(body + head).not.toMatch(RAW_INVISIBLE);
			expect(headers['cache-control']).toMatch(/^public, max-age=3600/);
		}
		expect(render('en').body).toContain(`${en}</h1>`);
	});

	it(toc ? 'lists its sections across, linked to their headings' : 'needs no contents', () => {
		const { data, body } = render('en');
		if (!toc) return expect(body).not.toContain('class="toc');
		expect(body).toContain('class="toc');
		for (const h of data.text.headings) expect(body).toContain(`id="${h.id}"`);
		expect(body).toContain(`href="#${data.text.headings[0].id}"`);
		expect(render('mn-MN').body).toContain('>Гарчиг</h2>');
	});

	it('stands its title and its whole text in bichig on the canvas, the Cyrillic kept for screen readers', () => {
		const { data, body } = render('mn-Mong');
		expect(body).toMatch(/<h1[^>]*><span class="mongol text[^"]*" aria-hidden="true">/);
		expect(data.text.html).toMatch(/[\u1820-\u18AF]/);
		expect(data.text.html).not.toMatch(/[\u0400-\u04FF]{3}/);
		expect(body).toContain('<div class="vh" lang="mn-Cyrl">');
		expect(body).not.toContain('class="toc');
	});
});

describe('the footer', () => {
	it('links each text to a page that exists, in every language', () => {
		const PREFIX = { 'mn-Mong': '', 'mn-MN': '/mn', en: '/en' } as const;
		for (const locale of LOCALES) {
			const shell = locale === 'mn-Mong' ? VerticalShell : HorizontalShell;
			const { body } = renderIn(locale, shell, { user: null, children: snippet('<p></p>') });
			const prefix = PREFIX[locale];
			const links = [...body.matchAll(/href="(\/[^"]*)"/g)].map((match) => match[1]);
			for (const path of ['/about', '/policy', '/terms', '/privacy']) {
				expect(links, locale).toContain(prefix + path);
				expect(existsSync(join(ROUTES, path, '+page.svelte'))).toBe(true);
			}
		}
	});
});
