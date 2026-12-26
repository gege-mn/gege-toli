import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertSuggestion } from '#lib/server/editorial/suggestions.ts';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { answer } from '#lib/server/test/route.ts';
import type { Status } from '#lib/words.ts';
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
const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Data) =>
	renderIn(locale, Page, { data } as never, { path: `/w/${data.word.id}`, routeId: '/w/[id]' });

describe('load /w/[id]', () => {
	it('gives the entry, its reviewer and what is around it, and lets it be cached', async () => {
		const { data, headers } = await open('3230');
		expect(data.word).toMatchObject({ id: 3230, roman: 'eimü', status: 'checked' });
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

	it('tells an editor alone how many suggestions on the entry wait, linking them', async () => {
		await db.prepare('DELETE FROM suggestions').run();
		const as = (role: 'reviewer' | 'editor') =>
			({ id: 2, role, name: null, display: 'named', ready: true, passkeyFresh: false }) as const;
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
		const see = async (user: ReturnType<typeof as> | null) => {
			const { event } = pageEvent('/w/3230', { db, params: { id: '3230' }, user });
			return load(event);
		};
		expect((await see(as('editor'))).waiting).toEqual({ count: 2, tab: 'open' });
		expect((await see(as('reviewer'))).waiting).toBeNull();
		expect((await see(null)).waiting).toBeNull();
		const data = await see(as('editor'));
		const { body } = show('en', { ...data, user: as('editor') } as Data);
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

describe('the page of an entry', () => {
	const LANGUAGES = [
		['mn-Mong', ''],
		['mn-MN', '/mn'],
		['en', '/en']
	] as const;
	const details = (body: string) => body.slice(body.indexOf('<details class="details'));

	it('stands the word large beside its Cyrillic, with what it is', async () => {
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

	it('keeps what few look for under one line, closed', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		const folded = details(body);
		expect(body).not.toMatch(/<details[^>]*\sopen/);
		expect(body.slice(0, body.indexOf(folded))).not.toMatch(
			/U\+18|№ 3230|An editor checked it|Often mistyped as/
		);
		// How far the spelling can be trusted, said in words, by whom and when.
		expect(folded).toContain('An editor checked it and confirmed it.');
		expect(folded).toMatch(/href="\/en\/u\/1"[^>]*>[\s\S]*Batmend Ganbaatar/);
		expect(folded).toContain('Nov 27, 2026');
		// The misspellings, the letters that differ marked in the script and the romanization.
		expect(folded).toContain('Often mistyped as');
		expect(folded).toContain('<span class="vh">Wrong: eyimü</span>');
		expect(folded).toMatch(/ᠡ&#x200D;<span class="differs">&#x200D;ᠶ/);
		expect(folded).toMatch(/e<mark[^>]*>y<\/mark>imü/);
		// Its romanization, which says every letter; codes are for no reader.
		expect(folded).toMatch(/<span lang="mn-Latn"[^>]*>eimü<\/span>/);
		expect(folded).toContain('aria-label="Copy the romanization"');
		expect(body).not.toContain('U+18');
		expect(folded).toContain('href="/en/w/3230/history"');
		expect(folded).toContain(
			'Gege Toli contributors. “ийм” (eimü). Gege Toli, № 3230. CC BY 4.0. https://toli.gege.mn/w/3230'
		);
		expect(folded).not.toContain('appears only before some endings');
		expect(show('en', (await open('45355')).data).body).toContain(
			'Its final н appears only before some endings.'
		);
		expect(show('en', (await open('709')).data).body).toContain(
			'An editor confirmed it by a general rule.'
		);
	});

	it('gives the meanings numbered, the rest of a long entry folded', async () => {
		const { data } = await open('3230');
		const senses = Array.from({ length: 7 }, (_, i) => ({ text: `утга ${i + 1}` }));
		const defined = { ...data, definitions: [{ n: 1, cyrillic: ['ийм'], words: [3230], senses }] };
		const { body } = show('en', defined);
		const [shown, rest] = body.split('2 more meanings');
		expect(shown).toContain('утга 5');
		expect(shown).not.toContain('утга 6');
		expect(rest).toContain('утга 7');
		expect(show('en', data).body).not.toContain('class="meanings');
	});

	it('gives a badge to what editors have confirmed, and to nothing else', async () => {
		const { data } = await open('3230');
		const badge = (status: Status, locale: 'en' | 'mn-MN' = 'en') =>
			/class="badge[^>]*>[\s\S]*?<\/svg>([^<]*)</.exec(
				show(locale, { ...data, word: { ...data.word, status } }).body
			)?.[1];
		expect(badge('checked')).toBe('Checked');
		expect(badge('checked', 'mn-MN')).toBe('Шалгасан');
		expect(badge('verified')).toBe('Verified');
		expect(badge('unchecked')).toBeUndefined();
		expect(badge('rejected')).toBeUndefined();
	});

	it('says of a name what it names, how many bear it, and nothing of trust', async () => {
		const { data } = await open('3230');
		const word = { ...data.word, names: ['person' as const], bearers: 16479 };
		const { body } = show('en', { ...data, word });
		expect(body).toContain('16,479 people');
		expect(body).not.toContain('An editor checked it');
		expect(body).not.toContain('class="badge');
		expect(show('mn-MN', { ...data, word }).body).toContain('хүний нэр');
	});

	it('stands on its shelf, the way to its neighbours', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		expect(body).toMatch(/data-id="3230"[^>]*aria-current="page"/);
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
		expect(body).toContain('Гэгэ толийн оролцогчид. «ийм» (eimü). Гэгэ толь, № 3230.');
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
			expect(body, locale).toMatch(new RegExp(`<a class="go[^"]*" href="${prefix}/w/3230"`));
			expect(body, locale).toMatch(/<div class="word wrong/);
		}
		const { body } = show('en', data);
		expect(body).toContain('This spelling was found wrong.');
		expect(body).toContain('Go to the right one');
		expect(body).toContain('The right spelling');
		// Nothing copies the wrong one.
		expect(body).not.toContain('aria-label="Copy the bichig"');
	});

	it('offers editors alone the split of an entry with several headwords', async () => {
		const as = (role: 'contributor' | 'reviewer' | 'editor' | 'owner') =>
			({ id: 2, role, name: null, display: 'named', ready: true, passkeyFresh: false }) as const;
		const several = (await open('1')).data;
		const one = (await open('3230')).data;
		for (const [locale, prefix] of LANGUAGES) {
			const render = (data: Data, user: ReturnType<typeof as> | null) =>
				show(locale, { ...data, user } as Data).body;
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
		// The separator is seen in the romanization, inside the folded detail.
		expect(data.word.roman).toContain('-');
		expect(details(show('en', data).body)).toContain(`>${data.word.roman}</span>`);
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

	it('links the other entries with the same spelling by their Cyrillic alone', async () => {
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
		expect(body).toContain('Same spelling, another word');
		expect(body).toMatch(new RegExp(`<a href="/en/w/${twin.id}"[^>]*>цаасан</a>`));
		const back = show('mn-Mong', (await open(String(twin.id))).data).body;
		expect(back).toContain('href="/w/45355"');
	});
});
