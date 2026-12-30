import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { appendEvents } from '#lib/server/events.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { answer } from '#lib/server/test/route.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';
import { clear, seedReal } from '#lib/server/test/words.ts';
import { renderIn, skippedHeading } from '#lib/testing/render.ts';
import { load } from './+page.server.ts';
import Page from './+page.svelte';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await clear(db);
	await seedReal(db, [3230, 4786, 46526, 46541]);
});

type Data = Awaited<ReturnType<typeof load>>;
const open = async (id: string) => {
	const { event, headers } = pageEvent(`/w/${id}/history`, { db, params: { id } });
	return { data: await load(event), headers };
};
const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Data) =>
	renderIn(locale, Page, { data } as never, {
		path: `/w/${data.word.id}/history`,
		routeId: '/w/[id]/history'
	});

const edit = async () => {
	const entry = (await getEntry(db, 3230))!;
	await changeEntry(db, {
		type: 'word.edit',
		actor: 1,
		id: 3230,
		doc: { ...entry.word, pos: ['pronoun'], misspellings: entry.word.misspellings?.slice(0, 1) },
		reason: 'Төлөөний үг',
		suggestionId: 6
	});
	await appendEvents(db, [
		{
			actor: 1,
			type: 'suggestion.open',
			wordId: 3230,
			suggestionId: 7,
			data: { kind: 'edit', proposal: {} }
		}
	]);
};

describe('load /w/[id]/history', () => {
	it('gives every event of the entry, newest first, and lets it be cached', async () => {
		await edit();
		const { data, headers } = await open('3230');
		expect(data.word.id).toBe(3230);
		expect(data.events.map((e) => e.type)).toEqual(['suggestion.open', 'word.edit', 'word.import']);
		expect(headers['cache-control']).toMatch(/^public/);
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
	});

	it('is not found for an entry that does not exist', async () => {
		expect(await answer(() => open('99999'))).toEqual({ kind: 'error', status: 404 });
		expect(await answer(() => open('x'))).toEqual({ kind: 'error', status: 404 });
	});
});

describe('the history of an entry', () => {
	it('tells each change in plain words, with who, when and why, and leads to its record in the log', async () => {
		await edit();
		const { data } = await open('3230');
		const { head, body } = show('en', data);
		expect(head).toContain('<title>History of ийм (eimü) · Gege Toli</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/w/3230/history"/>');
		expect(body).toMatch(/<h1[^>]*>\s*ийм\s*<\/h1>/);
		expect(body).toContain('Back to the entry');
		expect(body).toContain('href="/en/w/3230"');
		expect(body).toContain('Suggestion made');
		expect(body).toContain('href="/en/suggestions/7"');
		expect(body).toContain('Part of speech');
		expect(body).toContain('Pronoun');
		expect(body).toContain('Төлөөний үг');
		expect(body).toContain('Removed misspellings');
		expect(body).toContain('iimü');
		expect(body).toContain('href="/en/u/1"');
		for (const e of data.events) {
			expect(body).toContain(`href="/en/log/${e.id}"`);
			expect(body).toContain(`datetime="${e.at}"`);
		}
		// Hashes are the log's to show; here they are noise.
		expect(body).not.toContain(data.events[0].hash.slice(0, 12));
		expect(body.indexOf('Suggestion made')).toBeLessThan(body.indexOf('Pronoun'));
	});

	it('says at its end how the entry is cited', async () => {
		const { body } = show('en', (await open('3230')).data);
		expect(body).toMatch(
			/Cite this entry[\s\S]*Gege Toli contributors\. “ийм” \(eimü\)\. Gege Toli, № 3230\. CC BY 4\.0\. https:\/\/toli\.gege\.mn\/w\/3230</
		);
	});

	it('is a tab beside the others of a word with much to say', async () => {
		const { data } = await open('3230');
		const phrases = Array.from({ length: 7 }, (_, i) => ({ text: `ийм хэлц${i + 1}` }));
		const senses = [{ text: 'энэ мэт', phrases }];
		const defined = {
			...data,
			definitions: [{ n: 1, version: 1, writers: [], cyrillic: ['ийм'], words: [3230], senses }]
		};
		const { body } = show('en', defined);
		expect(body).toMatch(/<a href="\/en\/w\/3230\/history" aria-current="page"[^>]*>History/);
		expect(body).toContain('href="/en/w/3230?tab=phrases"');
		expect(body).not.toContain('Back to the entry');
		expect(skippedHeading(body)).toBeNull();
	});

	it('folds what the entry was after each change under it', async () => {
		await edit();
		const { data } = await open('3230');
		const states = data.events.map((e) => e.state?.map((s) => s.field));
		expect(states[0], 'a suggestion changes nothing').toBeUndefined();
		expect(states[1]).toContain('pos');
		expect(states[2]).not.toContain('pos');
		const { body } = show('en', data);
		const folds = body.match(/<details[\s\S]*?<\/details>/g)!;
		expect(folds).toHaveLength(2);
		expect(folds[0]).toContain('As it was then');
		expect(folds[0]).toContain('Pronoun');
		expect(folds[1]).toContain('ᠡᠢᠮᠦ');
		// Who had confirmed it by then, by name.
		expect(folds[1]).toMatch(/Confirmed by[\s\S]*Batmend Ganbaatar/);
	});

	it('says an import is where the word came in, and names no source', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		expect(body).toContain('Imported');
		expect(body).not.toMatch(/harvested|curated|third-party|licen[cs]e|tier/i);
		expect(show('mn-MN', data).body).toContain('Анх оруулсан');
	});

	it('is in bichig on the bichig site, with its twins, its numbers in Latin digits', async () => {
		await edit();
		const { data } = await open('3230');
		const { head, body } = show('mn-Mong', data);
		expect(head).toContain('<title>ийм (eimü): өөрчлөлтийн түүх · Гэгэ толь</title>');
		expect(body).toMatch(/class="events v[ "]/);
		expect(body).toMatch(/<h1[^>]*lang="mn-Cyrl"[^>]*>\s*ийм\s*<\/h1>/);
		for (const twin of ['Өөрчлөлтийн түүх', 'Анх оруулсан', 'Батмэнд Ганбаатар'])
			expect(body).toContain(`<span class="vh" lang="mn-Cyrl">${twin}</span>`);
		expect(body).toContain('Гэгэ толийн оролцогчид. «ийм» (eimü). Гэгэ толь, № 3230.');
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body).toContain('href="/w/3230"');
		expect(body).not.toMatch(RAW_INVISIBLE);
	});

	it('never writes an invisible character as itself', async () => {
		const { data } = await open('46526');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = show(locale, data);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
			expect(head, locale).not.toMatch(RAW_INVISIBLE);
			expect(body, locale).toContain('&#x180E;');
		}
		expect(show('mn-MN', data).body).toContain('Өөрчлөлтийн түүх');
	});

	it('goes down its headings one level at a time', async () => {
		await edit();
		const { data } = await open('3230');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			expect(skippedHeading(show(locale, data).body), locale).toBeNull();
		}
	});

	it('gives a number no twin on the bichig site: Latin digits read as they are', async () => {
		await edit();
		const { data } = await open('3230');
		const { body } = show('mn-Mong', data);
		expect(body).toMatch(/<span class="figure[^"]*">№ 6<\/span>/);
		expect(body).not.toMatch(/<span class="vh" lang="mn-Cyrl">№ \d+<\/span>/);
	});
});
