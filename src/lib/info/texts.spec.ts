import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent, props } from '#lib/server/test/page.ts';
import { seedPeople } from '#lib/server/test/people.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading } from '#lib/testing/render.ts';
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

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;
type Locale = (typeof LOCALES)[number];

async function about(locale: Locale) {
	const { event, headers } = pageEvent('/about', { locale, db });
	const data = await aboutLoad(event);
	return { data, headers, ...renderIn(locale, About, props(data), { path: '/about' }) };
}

describe('/about', () => {
	it('says how many words there are now, the same in every language', async () => {
		// The fixture holds five entries, none rejected.
		const said = {
			en: 'It now holds 5 words and names',
			'mn-MN': 'Одоогоор толинд 5 үг, нэр бүртгэгдсэн байна',
			'mn-Mong': /[\u1820-\u1842] 5 [\u1820-\u1842]/
		};
		for (const locale of LOCALES) {
			const { data, headers } = await about(locale);
			expect(data.words).toBe(5);
			expect(data.text.intro, locale).toMatch(said[locale]);
			expect(headers['cache-control']).toMatch(/^public, max-age=300/);
		}
	});

	it('keeps its links in the page’s language', async () => {
		expect((await about('en')).body).toContain('href="/en/signin"');
		expect((await about('mn-MN')).body).toContain('href="/mn/signin"');
		expect((await about('mn-Mong')).body).toContain('href="/signin"');
	});

	it('says whose the words, the meanings and the counts are', async () => {
		for (const locale of LOCALES) {
			const { body } = await about(locale);
			for (const href of [
				'https://creativecommons.org/licenses/by/4.0/',
				'https://toli.query.mn/',
				'https://creativecommons.org/licenses/by-nc-sa/3.0/',
				'https://www.1212.mn/'
			])
				expect(body, locale).toContain(`href="${href}"`);
		}
	});
});

const TEXTS = [
	{ path: '/about', load: null, Page: About, en: 'About Gege Toli', mn: 'Гэгэ толийн тухай' },
	{
		path: '/policy',
		load: policyLoad,
		Page: Policy,
		en: 'Editorial policy',
		mn: 'Редакцийн бодлого'
	},
	{
		path: '/terms',
		load: termsLoad,
		Page: Terms,
		en: 'Terms of contribution and use',
		mn: 'Оролцох, ашиглах нөхцөл'
	},
	{ path: '/privacy', load: privacyLoad, Page: Privacy, en: 'Privacy', mn: 'Нууцлалын бодлого' }
] as const;

describe.each(TEXTS)('$path', ({ path, load, Page, en, mn }) => {
	const render = async (locale: Locale) => {
		if (!load) return about(locale);
		const { event, headers } = pageEvent(path, { locale });
		const data = load(event);
		return { data, headers, ...renderIn(locale, Page, props(data), { path }) };
	};

	it('stands under its title with the day it changed, every section a part of it', async () => {
		// In bichig its blocks stand in a line, where what is between them would be a space.
		const joined = (html: string) => html.trim().replace(/>\s+</g, '><');
		for (const locale of LOCALES) {
			const { data, body, head } = await render(locale);
			const { intro, sections, updated } = data.text;
			expect(joined(body)).toContain(joined(intro));
			for (const { id, html } of sections) {
				expect(body, `${locale} ${id}`).toMatch(new RegExp(`<h2[^>]* id="${id}"`));
				expect(joined(body)).toContain(joined(html));
			}
			expect(body).toMatch(new RegExp(`<time datetime="${updated}"[ >]`));
			expect(skippedHeading(body)).toBeNull();
			expect(body + head).not.toMatch(RAW_INVISIBLE);
		}
		expect((await render('en')).body).toContain(`${en}</h1>`);
		expect((await render('en')).head).toContain(`<title>${en} · Gege Toli</title>`);
		expect((await render('mn-MN')).body).toContain(`${mn}</h1>`);
	});

	it('is bichig on the bichig site, its title Cyrillic to a machine and read out in it', async () => {
		const { data, body, head } = await render('mn-Mong');
		expect(head).toContain(`<title>${mn} · Гэгэ толь</title>`);
		expect(body).toMatch(
			new RegExp(
				`aria-hidden="true"[^>]*>[^<]*</span><span class="vh[^"]*" lang="mn-Cyrl">${mn}</span></h1>`
			)
		);
		expect(body).toContain(scriptHtml(formatDate(data.text.updated, 'mn-Mong')));
		for (const { title, twin } of data.text.sections) {
			expect(title).toMatch(/[\u1820-\u18AF]/);
			expect(body).toMatch(/<span class="vh[^"]*" lang="mn-Cyrl">/);
			expect(body).toContain(`lang="mn-Cyrl">${twin}</span></h2>`);
		}
	});

	it('lists its sections beside it across, when it is long', async () => {
		const { data, body } = await render('en');
		const list = body.match(/<nav[^>]* aria-label="Contents"[^]*?<\/nav>/)?.[0] ?? '';
		const wanted = path === '/about' ? [] : data.text.sections.map(({ id }) => `#${id}`);
		expect([...list.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual(wanted);
		expect((await render('mn-Mong')).body).not.toContain(m.info_contents({}, { locale: 'mn-MN' }));
	});
});

describe('the three that stay', () => {
	it('are kept an hour', () => {
		for (const { path, load } of TEXTS) {
			if (!load) continue;
			const { event, headers } = pageEvent(path, { locale: 'mn-MN' });
			load(event);
			expect(headers['cache-control']).toMatch(/^public, max-age=3600/);
		}
	});
});
