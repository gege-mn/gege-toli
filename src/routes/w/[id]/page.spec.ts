import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { toScript } from '#lib/bichig/roman.ts';
import { FIRST_OWN } from '#lib/definitions.ts';
import { insertSuggestion } from '#lib/server/editorial/suggestions.ts';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { answer } from '#lib/server/test/route.ts';
import { clear, seedReal } from '#lib/server/test/words.ts';
import type { SessionUser } from '#lib/session.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading } from '#lib/testing/render.ts';
import type { Status } from '#lib/words.ts';
import { load } from './+page.server.ts';
import Page from './+page.svelte';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await clear(db);
	// ийм (checked, misspellings), iimü (rejected → ийм), чамайгаа (rejected, with MVS),
	// its replacement, а/аа (several headwords), цаас (an unstable н), авдаг (by rule).
	await seedReal(db, [3230, 4786, 46526, 46541, 1, 45355, 709]);
});

type Data = Awaited<ReturnType<typeof load>>;
const open = async (id: string, user = null) => {
	const { event, headers } = pageEvent(`/w/${id}`, { db, params: { id }, user });
	const data = await load(event);
	return { data, headers };
};
type Shown = Data & { user?: SessionUser | null };
/** The page in a language, `at` what its address asks for. */
const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Shown, at = '', form: unknown = null) =>
	renderIn(locale, Page, { data, form } as never, {
		path: `/w/${data.word.id}${at}`,
		routeId: '/w/[id]'
	});
const as = (role: SessionUser['role'], passkeyFresh = false): SessionUser => ({
	id: 2,
	role,
	name: null,
	display: 'named',
	ready: true,
	passkeyFresh
});

/** A definition of ийм from toli.query.mn as it came; those written here count from FIRST_OWN. */
const SET = { n: 1, version: 1, writers: [], cyrillic: ['ийм'], words: [3230] };

/** Definitions of ийм with more set phrases than one page holds beside them. */
const MANY = [
	{
		n: 1,
		version: 1,
		writers: [],
		cyrillic: ['ийм'],
		words: [3230],
		senses: [
			{
				text: 'энэ мэт',
				examples: ['ийм юм'],
				phrases: ['ааш', 'байдал', 'зан', 'маяг', 'хүн'].map((word, i) => ({
					text: `ийм ${word}`,
					meaning: `тайлбар${i + 1}`
				}))
			},
			{
				text: 'үүнтэй адил',
				phrases: [{ text: 'ийм тийм', meaning: 'элдэв' }, { text: 'ийм учир' }]
			}
		]
	}
];

describe('load /w/[id]', () => {
	it('gives the entry, its reviewer and what is around it, and lets it be cached', async () => {
		const { data, headers } = await open('3230');
		expect(data.word).toMatchObject({ id: 3230, roman: 'eimü', status: 'checked' });
		expect(data.version).toBe(1);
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

	it('tells an editor alone how many suggestions on the entry wait, linking them', async () => {
		await db.prepare('DELETE FROM suggestions').run();
		const at = '2026-11-28T00:00:00.000Z';
		const proposal = JSON.stringify({});
		await db.batch([
			insertSuggestion(db, { id: 1, kind: 'edit', actor: 2, word_id: 3230, proposal }, at),
			insertSuggestion(
				db,
				{ id: 2, kind: 'edit', actor: 2, word_id: 3230, proposal, state: 'proposed' },
				at
			),
			insertSuggestion(
				db,
				{ id: 3, kind: 'edit', actor: 2, word_id: 3230, proposal, state: 'rejected' },
				at
			)
		]);
		const see = async (user: SessionUser | null) => {
			const { event } = pageEvent('/w/3230', { db, params: { id: '3230' }, user });
			return load(event);
		};
		expect((await see(as('editor'))).waiting).toEqual({ count: 2, tab: 'open' });
		expect((await see(as('reviewer'))).waiting).toBeNull();
		expect((await see(null)).waiting).toBeNull();
		const data = await see(as('editor'));
		const { body } = show('en', { ...data, user: as('editor') });
		expect(body).toMatch(/href="\/en\/suggestions\?entry=3230"[\s\S]*?Open suggestions[\s\S]*?>2</);
		await db.prepare("UPDATE suggestions SET state = 'pending' WHERE id = 1").run();
		expect((await see(as('editor'))).waiting).toEqual({ count: 2, tab: 'proposed' });
		await db.prepare('DELETE FROM suggestions').run();
		expect((await see(as('editor'))).waiting).toBeNull();
	});

	it('is not found for a number with no entry, or no number', async () => {
		for (const id of ['99999', '0', '-1', '01', 'abc', '3230x', '1e3']) {
			expect(await answer(() => open(id)), id).toEqual({ kind: 'error', status: 404 });
		}
	});
});

const LANGUAGES = [
	['mn-Mong', ''],
	['mn-MN', '/mn'],
	['en', '/en']
] as const;

describe('the page of an entry', () => {
	it('stands the word large beside its name, with what it is and a way to copy it', async () => {
		const { data } = await open('3230');
		const { head, body } = show('en', data);
		expect(head).toContain('<title>ийм (eimü) in Mongol bichig · Gege Toli</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/w/3230"/>');
		expect(head).toContain('"@type":"DefinedTerm"');
		expect(head).toContain('"name":"ийм"');
		expect(head).toContain('"inDefinedTermSet":{"@type":"DefinedTermSet","name":"Гэгэ толь"');
		expect(head).toContain('"termCode":"3230"');
		expect(body).toMatch(/<h1 id="headword"[^>]*lang="mn-Cyrl"[^>]*>\s*ийм\s*<\/h1>/);
		expect(body.indexOf('ᠡᠢᠮᠦ')).toBeLessThan(body.indexOf('<h1'));
		expect(body).toMatch(/lang="mn-Latn"[^>]*>eimü</);
		expect(body).toContain('aria-label="Copy the bichig"');
		expect(body).toContain('href="/en/w/3230/suggest"');
	});

	it('has all there is to say of most words on one page, and folds none of it', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		expect(body).not.toContain('<details');
		expect(body).not.toContain('aria-label="About the word"');
		// How far the spelling can be trusted, said in words, by whom and when.
		expect(body).toContain('An editor checked it and confirmed it.');
		expect(body).toMatch(/href="\/en\/u\/1"[^>]*>[\s\S]*Batmend Ganbaatar/);
		expect(body).toContain('Nov 27, 2026');
		// The misspellings, the letters that differ marked in the script and the romanization.
		expect(body).toContain('Often mistyped as');
		expect(body).toContain('<span class="vh">Wrong: eyimü</span>');
		expect(body).toMatch(/ᠡ&#x200D;<span class="differs">&#x200D;ᠶ/);
		expect(body).toMatch(/e<mark[^>]*>y<\/mark>imü/);
		// Its romanization says every letter; codes are for no reader.
		expect(body).toContain('aria-label="Copy the romanization"');
		expect(body).not.toContain('U+18');
		expect(body).toContain('aria-label="Cite this entry"');
		expect(body).toContain('href="/en/w/3230/history"');
		expect(body).not.toContain('appears only before some endings');
		expect(show('en', (await open('45355')).data).body).toContain(
			'Its final н appears only before some endings.'
		);
		expect(show('en', (await open('709')).data).body).toContain(
			'An editor confirmed it by a general rule.'
		);
	});

	it('gives every meaning, numbered, with its examples', async () => {
		const { data } = await open('3230');
		const senses = Array.from({ length: 7 }, (_, i) => ({
			text: `утга ${i + 1}`,
			examples: [`жишээ ${i + 1}`]
		}));
		const defined = { ...data, definitions: [{ ...SET, senses }] };
		const { body } = show('en', defined);
		for (const { text, examples } of senses) {
			expect(body).toContain(text);
			expect(body).toContain(examples[0]);
		}
		expect(body).toMatch(/<span class="n[^"]*" aria-hidden="true">7<\/span>/);
		expect(body).not.toContain('<details');
		expect(show('en', data).body).not.toContain('class="meanings');
	});

	describe('whose each meaning is', () => {
		const people = {
			2: {
				id: 2,
				name: { bichig: { given: toScript('dorǰi') }, cyrillic: { given: 'Дорж' } }
			},
			3: { id: 3, name: null }
		};
		const said = (n: number, writers: number[], text: string) => ({
			...SET,
			n,
			writers,
			senses: [{ text }]
		});
		const page = async (locale: 'en' | 'mn-MN' | 'mn-Mong', ...definitions: Shown['definitions']) =>
			show(locale, { ...(await open('3230')).data, people, definitions }).body;
		const credits = (body: string) =>
			[...body.matchAll(/<p class="credit[^>]*>([\s\S]*?)<\/p>/g)].map(([, line]) =>
				line
					.replace(/<[^>]*>/g, ' ')
					.replace(/\s+/g, ' ')
					.trim()
			);

		it('is said of the set, of the set changed by people, and of people', async () => {
			const body = await page(
				'en',
				said(1, [], 'энэ мэт'),
				said(2, [2, 3], 'тийм биш'),
				said(FIRST_OWN, [2], 'иймэрхүү')
			);
			const [set, changed, own] = credits(body);
			expect(set).toMatch(/^toli\.query\.mn .*CC BY-NC-SA 3\.0$/);
			expect(changed).toMatch(/^toli\.query\.mn .*Дорж.*№ 3.*CC BY-NC-SA 3\.0$/);
			expect(own).toMatch(/^Дорж .*CC BY 4\.0$/);
			expect(own).not.toContain('toli.query.mn');
			expect(body).toContain('href="/en/u/2"');
			expect(body).toContain('href="/en/u/3"');
		});

		it('is said of what another word’s phrase says of this one', async () => {
			const { data } = await open('3230');
			const meaning = 'а. элдэв; б. янз бүрийн';
			const borrowed = (saidIn: Data['saidIn']): Data => ({
				...data,
				people,
				definitions: [],
				said: {
					by: { ...data.word, id: 45355, cyrillic: ['цаас'] },
					phrase: { text: 'ийм', meaning }
				},
				saidIn
			});
			for (const locale of ['en', 'mn-MN', 'mn-Mong'] as const) {
				const { body } = show(locale, borrowed({ n: 1, writers: [3] }));
				expect(body).toContain('янз бүрийн');
				expect(body).not.toMatch(RAW_INVISIBLE);
				const [line, ...more] = credits(body);
				expect(line, locale).toMatch(/^toli\.query\.mn .*№ ?3.*CC BY-NC-SA 3\.0$/);
				expect(more).toEqual([]);
			}
			const own = credits(show('en', borrowed({ n: FIRST_OWN, writers: [2] })).body);
			expect(own).toEqual([expect.stringMatching(/^Дорж .*CC BY 4\.0$/)]);
		});

		it('is said once where it is the same of all', async () => {
			for (const locale of ['en', 'mn-MN', 'mn-Mong'] as const) {
				const body = await page(locale, said(1, [2], 'энэ мэт'), said(2, [2], 'тийм биш'));
				expect(credits(body), locale).toHaveLength(1);
				expect(body.indexOf('class="credit'), locale).toBeGreaterThan(body.indexOf('тийм биш'));
				expect(body).not.toMatch(RAW_INVISIBLE);
			}
		});
	});

	it('leads to a change to each meaning, and to a new one', async () => {
		const { data } = await open('3230');
		const links = (body: string) =>
			[...body.matchAll(/href="([^"]*\/meaning[^"]*)"/g)].map(([, href]) => href);
		expect(links(show('en', data).body)).toEqual(['/en/w/3230/meaning']);
		for (const [locale, prefix] of LANGUAGES)
			expect(links(show(locale, { ...data, definitions: MANY }).body), locale).toEqual([
				...MANY.map(({ n }) => `${prefix}/w/3230/meaning?n=${n}`),
				`${prefix}/w/3230/meaning`
			]);
		// Nothing is added to a word that is rejected.
		expect(links(show('en', (await open('4786')).data).body)).toEqual([]);
	});

	it('says beside the name how far it was checked, sure of what editors have confirmed', async () => {
		const { data } = await open('3230');
		const said = (status: Status, locale: 'en' | 'mn-MN' = 'en') => {
			const { body } = show(locale, { ...data, word: { ...data.word, status } });
			const [, kind, text] = /class="trust( sure)?[^>]*>([\s\S]*?)<\/span>/.exec(body) ?? [];
			return text && [text.replace(/<svg[\s\S]*<\/svg>/, '').trim(), kind ? 'sure' : 'unsure'];
		};
		expect(said('checked')).toEqual(['Checked', 'sure']);
		expect(said('checked', 'mn-MN')).toEqual(['Шалгасан', 'sure']);
		expect(said('verified')).toEqual(['Verified', 'sure']);
		expect(said('unchecked')).toEqual(['unchecked', 'unsure']);
		expect(said('rejected')).toBeUndefined();
	});

	it('says of a name what it names, how many bear it, and nothing of trust', async () => {
		const { data } = await open('3230');
		const word = { ...data.word, names: ['person' as const], bearers: 16479 };
		const { body } = show('en', { ...data, word });
		expect(body).toContain('16,479 people');
		expect(body).not.toContain('An editor checked it');
		expect(body).not.toContain('class="trust');
		expect(show('mn-MN', { ...data, word }).body).toContain('хүний нэр');
	});

	it('stands on its shelf, the way to its neighbours', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		expect(body).toMatch(/class="at[^"]*"[^>]*data-id="3230"[^>]*aria-current="page"/);
		const { words, at } = data.shelf;
		const beside = [words[at - 1], words[at + 1]].filter(Boolean);
		expect(beside.length).toBeGreaterThan(0);
		for (const near of beside) expect(body).toContain(`href="/en/w/${near.id}"`);
	});

	it('is in bichig on the bichig site, with Cyrillic for screen readers and search engines', async () => {
		const { data } = await open('3230');
		const { head, body } = show('mn-Mong', data);
		expect(head).toContain('<title>ийм (eimü) монгол бичгээр · Гэгэ толь</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/w/3230"/>');
		expect(body).toMatch(/<h1 id="headword"[^>]*>\s*ийм\s*<\/h1>/);
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Батмэнд Ганбаатар</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Ингэж андуурч бичих нь элбэг</span>');
		expect(body).toContain('Редактор шалгаж баталсан.');
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		for (const [span, rest] of body.matchAll(/<span class="[^"]*\bmongol text[^"]*"([^>]*)>/g))
			// A number is read as it stands.
			expect(rest, span).toMatch(/aria-hidden="true"|lang="und-Latn"/);
	});

	it('leads from a rejected spelling to the right one, which it shows', async () => {
		const { data } = await open('4786');
		for (const [locale, prefix] of LANGUAGES) {
			const { body } = show(locale, data);
			expect(body, locale).not.toContain('/w/4786/suggest"');
			expect(body, locale).toMatch(new RegExp(`<a class="button primary[^>]*${prefix}/w/3230"`));
			expect(body, locale).toMatch(/<div class="word wrong/);
			// The shelf is open at the right one, which is not the page's own.
			expect(body, locale).toMatch(/<a [^>]*class="at[^"]*"[^>]*data-id="3230"/);
			expect(body, locale).not.toMatch(/data-id="3230"[^>]*aria-current/);
		}
		const { body } = show('en', data);
		expect(body).toContain('This spelling was found wrong.');
		expect(body).toContain('Go to the right one');
		expect(body).toContain('The right spelling');
		// Nothing copies the wrong one.
		expect(body).not.toContain('aria-label="Copy the bichig"');
	});

	it('offers editors alone the split of an entry with several headwords', async () => {
		const several = (await open('1')).data;
		const one = (await open('3230')).data;
		for (const [locale, prefix] of LANGUAGES) {
			const render = (data: Data, user: SessionUser | null) => show(locale, { ...data, user }).body;
			for (const role of ['editor', 'owner'] as const) {
				expect(render(several, as(role)), locale).toContain(`href="${prefix}/w/1/split"`);
				expect(render(one, as(role)), locale).not.toContain('/split"');
			}
			for (const user of [as('contributor'), as('reviewer'), null]) {
				expect(render(several, user), locale).not.toContain('/split"');
				expect(render(several, user), locale).toContain(`href="${prefix}/w/1/suggest"`);
			}
		}
	});

	it('writes invisible characters as references, never as themselves', async () => {
		const { data } = await open('46526');
		expect(data.word.bichig).toContain('\u180E');
		for (const [locale] of LANGUAGES) {
			const { head, body } = show(locale, data);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
			expect(head, locale).not.toMatch(RAW_INVISIBLE);
			expect(body, locale).toContain('&#x180E;');
			expect(body, locale).not.toContain('MVS');
		}
		// The separator is seen in the romanization.
		expect(data.word.roman).toContain('-');
		expect(show('en', data).body).toMatch(
			new RegExp(`<span lang="mn-Latn"[^>]*>${data.word.roman}</span>`)
		);
	});

	it('shows the other Cyrillic spellings of the word under its headword', async () => {
		const { data } = await open('1');
		const [first, ...rest] = data.word.cyrillic;
		for (const [locale] of LANGUAGES) {
			const { body } = show(locale, data);
			expect(body, locale).toMatch(new RegExp(`<h1[^>]*>\\s*${first}\\s*</h1>`));
			expect(body, locale).toMatch(new RegExp(`<p class="others[^>]*>${rest.join('; ')}</p>`));
		}
	});

	it('tells the few other entries with the same spelling apart beside the name', async () => {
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
				status: 'unchecked'
			}
		});
		const { body } = show('en', (await open('45355')).data);
		expect(body).toContain('Written alike');
		expect(body).toMatch(
			new RegExp(`<a class="one[^"]*" href="/en/w/${twin.id}">[\\s\\S]*?>цаасан</span></a>`)
		);
		// This one stands among them, and leads nowhere.
		expect(body).toMatch(
			/<span class="one[^"]*" aria-current="page">[\s\S]*?>цаас<\/span><\/span>/
		);
		const back = show('mn-Mong', (await open(String(twin.id))).data).body;
		expect(back).toContain('href="/w/45355"');
	});
});

describe('the tabs of a word with much to say', () => {
	const PHRASES = MANY[0].senses.flatMap((sense) => sense.phrases.map(({ text }) => text));
	const many = async () => ({ ...(await open('3230')).data, definitions: MANY });
	/** The phrases that are listed, in order. */
	const listed = (body: string) =>
		[...body.matchAll(/<li lang="mn-Cyrl"[^>]*>\s*<(?:a|b)[^>]*>([^<]+)</g)].map(
			([, text]) => text
		);

	it('have each an address of their own, which says which is open', async () => {
		const data = await many();
		for (const [locale, prefix] of LANGUAGES) {
			const at = `${prefix}/w/3230`;
			const tabs = [at, `${at}?tab=phrases`, `${at}?tab=spelling`, `${at}/history`];
			for (const [i, query] of ['', '?tab=phrases', '?tab=spelling'].entries()) {
				const { head, body } = show(locale, data, query);
				const [nav] = /<nav class="tabs [^"]*large[\s\S]*?<\/nav>/.exec(body)!;
				const links = [...nav.matchAll(/<a href="([^"]*)"( aria-current="page")?/g)];
				expect(links.map(([, href]) => href)).toEqual(tabs);
				expect(links.map(([, , current]) => !!current)).toEqual(tabs.map((_, n) => n === i));
				// Whichever is open, it is one page to a search engine.
				expect(head).toContain(`<link rel="canonical" href="https://toli.gege.mn${at}"/>`);
				expect(body.match(/<h1[\s>]/g)).toHaveLength(1);
				expect(skippedHeading(body), `${locale} ${query}`).toBeNull();
				expect(body).not.toMatch(RAW_INVISIBLE);
			}
		}
		const { body } = show('en', data);
		expect(body).toMatch(/Meanings <span class="figure[^"]*">2</);
		expect(body).toMatch(/Phrases <span class="figure[^"]*">7</);
	});

	it('stand for what the page of another word has in one, each part in its own', async () => {
		const data = await many();
		const [meanings, phrases, spelling] = ['', '?tab=phrases', '?tab=spelling'].map(
			(at) => show('en', data, at).body
		);
		expect(meanings).toContain('ийм юм');
		expect(listed(meanings)).toEqual([]);
		expect(meanings).toMatch(/href="\/en\/w\/3230\?tab=phrases&amp;of=1"[^>]*>5 phrases/);
		expect(meanings).toMatch(/href="\/en\/w\/3230\?tab=phrases&amp;of=2"[^>]*>2 phrases/);
		expect(listed(phrases)).toEqual(PHRASES);
		expect(phrases).toContain('тайлбар5');
		expect(phrases).not.toContain('ийм юм');
		expect(spelling).toContain('An editor checked it and confirmed it.');
		expect(spelling).toContain('Often mistyped as');
		expect(spelling).toMatch(/Romanization[\s\S]*?<[^>]*lang="mn-Latn"[^>]*>eimü</);
		for (const body of [meanings, phrases]) expect(body).not.toContain('Often mistyped as');
		for (const body of [meanings, phrases, spelling])
			expect(body).toContain('href="/en/w/3230/suggest"');
	});

	it('narrow the phrases by what the address asks for', async () => {
		const [data, own] = [await many(), { id: 1, bichig: (await open('1')).data.word.bichig }];
		const defined = { ...data, phraseEntries: { 'ийм учир': own } };
		const ask = (query: string) => show('en', defined, `?tab=phrases${query}`).body;
		expect(listed(ask('&of=2'))).toEqual(['ийм тийм', 'ийм учир']);
		expect(listed(ask('&of=own'))).toEqual(['ийм учир']);
		expect(listed(ask('&q=ТИЙМ'))).toEqual(['ийм тийм']);
		expect(listed(ask('&of=1&q=зан'))).toEqual(['ийм зан']);
		expect(listed(ask('&of=2&q=зан'))).toEqual([]);
		// One that has an entry leads to it; a way there is not is none.
		expect(ask('')).toMatch(/<a href="\/en\/w\/1"[^>]*>ийм учир</);
		expect(listed(ask('&of=9'))).toEqual(PHRASES);
		expect(ask('&q=байхгүй')).toContain('No such phrase');
		// On the bichig site it stands in the script, before those that are only said.
		const { body } = show('mn-Mong', defined, '?tab=phrases');
		expect(body.indexOf('href="/w/1"')).toBeLessThan(body.indexOf('ийм ааш'));
		expect(listed(body)).toEqual(PHRASES.filter((text) => text !== 'ийм учир'));
	});

	it('are for no other word, whatever its address asks for', async () => {
		const few = (await open('3230')).data;
		const wrong = { ...(await open('4786')).data, definitions: MANY };
		for (const data of [few, wrong]) {
			for (const at of ['?tab=phrases', '?tab=spelling', '?tab=nonsense'])
				expect(show('en', data, at).body).toBe(show('en', data).body);
			expect(show('en', data).body).not.toContain('aria-label="About the word"');
		}
	});
});

it('shows the romanization of a word in every language', async () => {
	const { data } = await open('3230');
	for (const [locale] of LANGUAGES)
		expect(show(locale, data).body, locale).toMatch(/lang="mn-Latn"[^>]*>eimü</);
});

describe('vouching for a word on its page', () => {
	const vouch = (body: string) =>
		/<form method="POST"[^>]*\/confirm"[\s\S]*?<\/form>/.exec(body)?.[0];

	it('is for an editor, one press about the one word while nobody has checked it', async () => {
		const { data } = await open('45355');
		for (const [locale, prefix] of LANGUAGES) {
			const { body } = show(locale, { ...data, user: as('editor', true) });
			expect(vouch(body), locale).toContain(`action="${prefix}/w/45355?/confirm"`);
			expect(vouch(body), locale).toContain('name="version" value="1"');
			expect(body.match(/type="submit"/g), locale).toHaveLength(1);
			// Nothing there leads to other words that wait.
			expect(body, locale).not.toContain('/review');
		}
		for (const user of [as('reviewer', true), as('contributor', true), null]) {
			const { body } = show('en', { ...data, user });
			expect(vouch(body)).toBeUndefined();
			expect(body).toContain('No one has checked it yet.');
			expect(body).toMatch(/<a class="button[^>]*href="\/en\/w\/45355\/suggest"/);
		}
		const checked = (await open('3230')).data;
		expect(vouch(show('en', { ...checked, user: as('editor', true) }).body)).toBeUndefined();
	});

	it('is for people’s names too, of which readers are told nothing', async () => {
		const { data } = await open('45355');
		const name = { ...data, word: { ...data.word, names: ['person' as const] } };
		const { body } = show('en', { ...name, user: as('editor', true) });
		expect(vouch(body)).toBeDefined();
		expect(body).toContain('No one has checked it yet.');
		const plain = show('en', name).body;
		expect(plain).not.toContain('No one has checked it yet.');
		expect(plain).toContain('href="/en/w/45355/suggest"');
	});

	it('asks for a passkey again first, and comes back to the word', async () => {
		const { data } = await open('45355');
		const { body } = show('en', { ...data, user: as('editor') });
		expect(vouch(body)).toBeUndefined();
		expect(body).toContain('href="/en/account?passkey=1&amp;redirectTo=%2Fen%2Fw%2F45355"');
	});

	it('stands in the tab of the spelling, which the others lead to', async () => {
		const word = { ...(await open('3230')).data.word, status: 'unchecked' as const };
		const data = { ...(await open('3230')).data, word, definitions: MANY };
		const user = as('editor', true);
		const first = show('en', { ...data, user }).body;
		expect(vouch(first)).toBeUndefined();
		expect(first).toMatch(/href="\/en\/w\/3230\?tab=spelling"[^>]*>Check</);
		const spelling = show('en', { ...data, user }, '?tab=spelling').body;
		expect(vouch(spelling)).toContain('action="/en/w/3230?tab=spelling&amp;/confirm"');
		expect(spelling).not.toMatch(/>Check</);
	});

	it('says beside the word why it was refused', async () => {
		const { data } = await open('45355');
		const refused = { action: 'confirm', n: 45355, errors: { form: 'stale' } };
		const { body } = show('en', { ...data, user: as('editor', true) }, '', refused);
		expect(body).toMatch(/id="trust"[\s\S]*role="alert"[\s\S]*\/confirm"/);
		// Somebody else has confirmed it meanwhile: nothing is left to press, and it still says why.
		const checked = (await open('3230')).data;
		const late = show('en', { ...checked, user: as('editor', true) }, '', { ...refused, n: 3230 });
		expect(vouch(late.body)).toBeUndefined();
		expect(late.body).toMatch(/role="alert"[\s\S]*id="trust"/);
	});
});
