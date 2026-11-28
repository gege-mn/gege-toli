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
		doc: { ...entry.word, pos: 'pronoun', misspellings: entry.word.misspellings?.slice(0, 1) },
		reason: 'Төлөөний үг'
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
	it('tells each change in plain words, with who, when and why, and links its record in the log', async () => {
		await edit();
		const { data } = await open('3230');
		const { head, body } = show('en', data);
		expect(head).toContain('<title>History of ийм (eimü) · Gege Toli</title>');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/w/3230/history"/>');
		expect(body).toContain('<h1');
		expect(body).toContain('Back to the entry');
		expect(body).toContain('href="/en/w/3230"');
		expect(body).toContain('Suggestion made');
		expect(body).toContain('href="/en/suggestions/7"');
		expect(body).toContain('Edited');
		expect(body).toContain('Part of speech');
		expect(body).toContain('Pronoun');
		expect(body).toContain('Төлөөний үг');
		expect(body).toContain('Removed misspellings');
		expect(body).toContain('iimü');
		expect(body).toContain('See it in the log');
		for (const e of data.events) expect(body).toContain(`href="/en/log/${e.id}"`);
		// Hashes are the log's to show; here they are noise.
		expect(body).not.toContain(data.events[0].hash.slice(0, 12));
		expect(body.indexOf('Suggestion made')).toBeLessThan(body.indexOf('Edited'));
		// The first state is the word as it was, not a list of fields.
		expect(body).toMatch(/class="snapshot[\s\S]*ᠡᠢᠮᠦ[\s\S]*ийм/);
		expect(body).not.toContain('>Bichig<');
	});

	it('says an import is an import into Gege Toli, and names no source', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		expect(body).toContain('Imported into Gege Toli');
		expect(body).not.toMatch(/harvested|curated|third-party|licen[cs]e|tier/i);
		expect(show('mn-MN', data).body).toContain('Гэгэ толинд оруулсан');
	});

	it('says who did it and when one way, and names a checker who brought the word in once', async () => {
		const { data } = await open('3230');
		const { body } = show('en', data);
		// "name · date", as on /changes and /log.
		expect(body).toMatch(
			/class="byline[^"]*"[\s\S]*?Batmend Ganbaatar[\s\S]*?class="dot[^"]*"[^>]*>·<\/span>\s*<time/
		);
		// The importer checked it: "Checked · date", the name not said again.
		const snapshot = body.slice(body.indexOf('class="snapshot'));
		expect(snapshot).toContain('Checked');
		expect(snapshot).not.toContain('Checked by');
		expect(snapshot).not.toContain('Batmend Ganbaatar');
		expect(show('mn-MN', data).body).toContain('Бүртгэлээс үзэх');
	});

	it('is in bichig on the bichig site, with its twins, its numbers in Latin digits', async () => {
		await edit();
		const { data } = await open('3230');
		const { head, body } = show('mn-Mong', data);
		expect(head).toContain('<title>ийм (eimü): өөрчлөлтийн түүх · Гэгэ толь</title>');
		expect(body).toMatch(/class="history v[ "]/);
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Өөрчлөлтийн түүх</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Гэгэ толинд оруулсан</span>');
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Батмэнд Ганбаатар</span>');
		expect(body).toMatch(/№ \d+/);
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
		expect(body).toMatch(/<span class="figure[^"]*">№ \d+<\/span>/);
		expect(body).not.toMatch(/<span class="vh" lang="mn-Cyrl">№ \d+<\/span>/);
	});
});
