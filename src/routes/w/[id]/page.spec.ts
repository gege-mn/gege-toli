import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { answer } from '#lib/server/test/route.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';
import { clear, seedReal } from '#lib/server/test/words.ts';
import { renderIn } from '#lib/testing/render.ts';
import { load } from './+page.server.ts';
import Page from './+page.svelte';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await clear(db);
	// ийм (ruled, misspellings), iimü (rejected → ийм), чамайгаа (rejected, with MVS),
	// its replacement, а/аа (several headwords), цаас (an unstable н), авдаг (by rule).
	await seedReal(db, [3230, 4786, 46526, 46541, 1, 45355, 709]);
});

type Data = Awaited<ReturnType<typeof load>>;
const open = async (id: string, user = null) => {
	const { event, headers } = pageEvent(`/w/${id}`, { db, params: { id }, user });
	const data = await load(event);
	return { data, headers };
};
const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Data) =>
	renderIn(locale, Page, { data } as never, { path: `/w/${data.word.id}`, routeId: '/w/[id]' });

describe('load /w/[id]', () => {
	it('gives the entry, its reviewer and what is around it, and lets it be cached', async () => {
		const { data, headers } = await open('3230');
		expect(data.word).toMatchObject({ id: 3230, roman: 'eimü', status: 'ruled' });
		expect(data.needsSplit).toBe(false);
		expect(data.replacement).toBeNull();
		expect(data.replaces.map((e) => e.id)).toEqual([4786]);
		expect(data.homographs).toEqual([]);
		expect(data.people[1].name?.cyrillic?.given).toBe('Батмэнд');
		expect(headers['cache-control']).toMatch(/^public, max-age=60/);
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
	});

	it('keeps a signed-in person’s copy to them', async () => {
		const user = {
			id: 1,
			role: 'owner',
			name: null,
			display: 'named',
			ready: true,
			passkeyFresh: false
		} as const;
		const { event, headers } = pageEvent('/w/3230', { db, params: { id: '3230' }, user });
		await load(event);
		expect(headers['cache-control']).toBe('private, no-cache');
	});

	it('is not found for a number with no entry, or no number', async () => {
		for (const id of ['99999', '0', '-1', '01', 'abc', '3230x', '1e3']) {
			expect(await answer(() => open(id)), id).toEqual({ kind: 'error', status: 404 });
		}
	});
});

describe('the page of an entry', () => {
	it('stands the word in bichig first, with its Cyrillic, romanization and review', async () => {
		const { data } = await open('3230');
		const { head, body } = show('en', data);
		expect(head).toContain('<title>ийм (eimü) in Mongol bichig · Gege Toli</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/w/3230"/>');
		expect(head).toContain('"@type":"DefinedTerm"');
		expect(head).toContain('"name":"ийм"');
		expect(head).toContain('"inDefinedTermSet":{"@type":"DefinedTermSet","name":"Гэгэ толь"');
		expect(head).toContain('"termCode":"3230"');
		expect(body).toMatch(
			/<h1[^>]*>[\s\S]*lang="mn-Mong"[\s\S]*<span class="vh" lang="mn-Cyrl">ийм<\/span>/
		);
		expect(body.indexOf('ᠡᠢᠮᠦ')).toBeLessThan(body.indexOf('eimü'));
		expect(body).toContain('Ruled');
		expect(body).toContain('Decided by an editor.');
		expect(body).toContain('Stem');
		// Misspellings, each in bichig with its romanization.
		expect(body).toContain('Often mistyped as');
		expect(body).toContain('ᠡᠶᠢᠮᠦ');
		expect(body).toContain('eyimü');
		expect(body).toContain('iimü');
		// The review, by name, linked.
		expect(body).toMatch(/href="\/en\/u\/1"[^>]*>[\s\S]*Batmend Ganbaatar/);
		expect(body).toContain('27 November 2026');
		expect(body).toContain('A person checked this word on its own.');
		// What to do, and the citation with the permanent address.
		expect(body).toContain('href="/en/w/3230/suggest"');
		expect(body).toContain('href="/en/w/3230/history"');
		expect(body).toContain(
			'Gege Toli contributors. “ийм” (eimü). Gege Toli, № 3230. CC BY 4.0. https://toli.gege.mn/w/3230'
		);
		// The code points, the invisible ones named.
		expect(body).toContain('U+1821');
		expect(body).toContain('U+1826');
		// Copying is the browser's to offer once the page runs; until then the text is there.
		expect(body).not.toContain('Copy the bichig');
		expect(body).not.toContain('may hold several words');
		expect(body).not.toContain('Unstable н');
	});

	it('is in bichig on the bichig site, with Cyrillic for screen readers and search engines', async () => {
		const { data } = await open('3230');
		const { head, body } = show('mn-Mong', data);
		expect(head).toContain('<title>ийм (eimü) монгол бичгээр · Гэгэ толь</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/w/3230"/>');
		expect(body).toMatch(/<article class="entry v[ "]/);
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">ийм</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Батмэнд Ганбаатар</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Ингэж андуурч бичих нь элбэг</span>');
		expect(body).toContain('Редактор шийдсэн.');
		// The entry's number and dates in Latin digits, lying in their columns.
		expect(body).toContain('№ 3230');
		expect(body).toMatch(/lang="und-Latn">\s*2026\.11\.27/);
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body).toContain('Гэгэ толийн оролцогчид. «ийм» (eimü). Гэгэ толь, № 3230.');
		// Every word of bichig is hidden behind its twin; Latin digits are read as they are.
		for (const [span, rest] of body.matchAll(/<span class="[^"]*\bmongol\b[^"]*"([^>]*)>/g)) {
			if (!rest.includes('lang="und-Latn"')) expect(rest, span).toContain('aria-hidden="true"');
		}
		expect(body).not.toMatch(RAW_INVISIBLE);
	});

	it('reads in Cyrillic on the Cyrillic site', async () => {
		const { data } = await open('3230');
		const { head, body } = show('mn-MN', data);
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/mn/w/3230"/>');
		expect(body).toContain('Хяналт');
		expect(body).toContain('Батмэнд Ганбаатар');
		expect(body).toContain('href="/mn/w/3230/suggest"');
		expect(body).toContain('Засвар санал болгох');
	});

	it('says a rejected entry was rejected, and links what replaced it', async () => {
		const { data } = await open('4786');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { body } = show(locale, data);
			expect(body, locale).toMatch(/class="notice warning[^"]*rejected/);
			expect(body, locale).toContain(
				`href="${locale === 'en' ? '/en' : locale === 'mn-MN' ? '/mn' : ''}/w/3230"`
			);
		}
		const { body } = show('en', data);
		expect(body).toContain('This spelling was rejected');
		expect(body).toContain('Replaced by');
		expect(body).toContain('Rejected');
	});

	it('names the rejected entries it replaced, so a spelling sent to it is not lost', async () => {
		const { data } = await open('3230');
		for (const [locale, prefix, title] of [
			['mn-Mong', '', 'Энэ үгээр сольсон бичлэг'],
			['mn-MN', '/mn', 'Энэ үгээр сольсон бичлэг'],
			['en', '/en', 'Replaces']
		] as const) {
			const { body } = show(locale, data);
			expect(body, locale).toContain(title);
			expect(body, locale).toContain(`href="${prefix}/w/4786"`);
		}
		expect((await open('4786')).data.replaces).toEqual([]);
		expect(show('en', (await open('709')).data).body).not.toContain('Replaces');
	});

	it('offers editors the split of an entry with several headwords, and everyone a suggestion', async () => {
		const as = (role: 'contributor' | 'reviewer' | 'editor' | 'owner') =>
			({ id: 2, role, name: null, display: 'named', ready: true, passkeyFresh: false }) as const;
		const several = (await open('1')).data;
		const one = (await open('3230')).data;
		for (const [locale, prefix, split] of [
			['mn-Mong', '', 'Үгийг салгах'],
			['mn-MN', '/mn', 'Үгийг салгах'],
			['en', '/en', 'Split the entry']
		] as const) {
			const render = (data: Data, user: ReturnType<typeof as> | null) =>
				show(locale, { ...data, user } as Data).body;
			for (const role of ['editor', 'owner'] as const) {
				const body = render(several, as(role));
				expect(body, `${locale} ${role}`).toContain(`href="${prefix}/w/1/split"`);
				expect(body, `${locale} ${role}`).toContain(split);
				expect(body, `${locale} ${role}`).toContain(`href="${prefix}/w/1/suggest"`);
				expect(render(one, as(role)), `${locale} ${role}`).not.toContain('/split"');
			}
			for (const user of [as('contributor'), as('reviewer'), null]) {
				const body = render(several, user);
				expect(body, `${locale} ${user?.role}`).not.toContain('/split"');
				expect(body, `${locale} ${user?.role}`).not.toContain(split);
				expect(body, `${locale} ${user?.role}`).toContain(`href="${prefix}/w/1/suggest"`);
			}
		}
	});

	it('writes invisible characters as references, never as themselves', async () => {
		const { data } = await open('46526');
		expect(data.word.bichig).toContain('\u180E');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = show(locale, data);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
			expect(head, locale).not.toMatch(RAW_INVISIBLE);
			expect(body, locale).toContain('&#x180E;');
			expect(body, locale).toContain('MVS');
		}
	});

	it('says when an entry may hold several words, and when its н is unstable', async () => {
		const split = show('en', (await open('1')).data).body;
		expect(split).toContain('May hold several words');
		expect(split).toContain('а, аа');
		const n = show('en', (await open('45355')).data).body;
		expect(n).toContain('Unstable н');
		expect(n).toContain('Its final н appears only before some endings.');
		const ruled = show('en', (await open('709')).data).body;
		expect(ruled).toContain('By rule');
		expect(ruled).not.toContain('May hold several words');
	});

	it('links the other entries with the same spelling, as other words', async () => {
		const paper = (await getEntry(db, 45355))!.word;
		const twin = await changeEntry(db, {
			type: 'word.create',
			actor: 1,
			doc: {
				lang: 'mn',
				bichig: paper.bichig,
				roman: paper.roman,
				cyrillic: ['цаасан'],
				kind: 'form',
				status: 'unreviewed'
			}
		});
		const { body } = show('en', (await open('45355')).data);
		expect(body).toContain('Same spelling, another word');
		expect(body).toContain(`href="/en/w/${twin.id}"`);
		expect(body).toContain('цаасан');
		const back = show('mn-Mong', (await open(String(twin.id))).data).body;
		expect(back).toContain('href="/w/45355"');
	});
});
