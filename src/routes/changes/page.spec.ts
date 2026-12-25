import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { dayOf } from '#lib/day.ts';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { appendEvents } from '#lib/server/events.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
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
	await seedReal(db, [3230, 46526, 46541]);
});

type Data = Awaited<ReturnType<typeof load>>;
const open = async (query = '') => {
	const { event, headers } = pageEvent(`/changes${query}`, { db });
	return { data: await load(event), headers };
};
const show = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Data) =>
	renderIn(locale, Page, { data } as never, { path: '/changes', routeId: '/changes' });

const happen = async () => {
	const entry = (await getEntry(db, 46526))!;
	await changeEntry(db, {
		type: 'word.edit',
		actor: 1,
		id: 46526,
		doc: { ...entry.word, pos: ['pronoun'] },
		reason: 'Төлөөний үг'
	});
	await appendEvents(db, [
		{
			actor: 1,
			type: 'suggestion.open',
			wordId: 3230,
			suggestionId: 7,
			data: { kind: 'edit', proposal: {} }
		},
		{ actor: 1, type: 'role.change', subject: 1, data: { from: 'reviewer', to: 'owner' } }
	]);
};

describe('load /changes', () => {
	it('gives the recent changes, no imports, and lets them be cached', async () => {
		await happen();
		const { data, headers } = await open();
		expect(data.filter).toBe('all');
		expect(data.events.map((e) => e.type)).toEqual(['role.change', 'suggestion.open', 'word.edit']);
		expect(headers['cache-control']).toMatch(/^public/);
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
	});

	it('filters by kind, ignores a kind it does not know, and pages by a cursor', async () => {
		await happen();
		expect((await open('?type=entries')).data.events.map((e) => e.type)).toEqual(['word.edit']);
		expect((await open('?type=suggestions')).data.events.map((e) => e.type)).toEqual([
			'suggestion.open'
		]);
		expect((await open('?type=roles')).data.events.map((e) => e.type)).toEqual(['role.change']);
		expect((await open('?type=nope')).data.filter).toBe('all');
		const all = (await open()).data.events;
		const older = (await open(`?before=${all[0].id}`)).data;
		expect(older.before).toBe(all[0].id);
		expect(older.events.map((e) => e.id)).toEqual(all.slice(1).map((e) => e.id));
		expect((await open('?before=abc')).data.before).toBeNull();
	});
});

describe('the recent changes', () => {
	it('lists each change with what it is about, the filters and the feed', async () => {
		await happen();
		const { data } = await open();
		const { head, body } = show('en', data);
		expect(head).toContain('<title>Recent changes · Gege Toli</title>');
		expect(head).toContain(
			'<link rel="alternate" type="application/atom+xml" title="Recent changes" href="https://toli.gege.mn/changes.atom"/>'
		);
		expect(body).toContain('Recent changes');
		expect(body).toMatch(/href="\/en\/changes\?type=entries"/);
		expect(body).toMatch(/aria-current="page"[^>]*>[\s\S]*?All/);
		expect(body).toContain('href="/en/w/46526"');
		expect(body).toContain('Part of speech');
		expect(body).toContain('Pronoun');
		expect(body).toContain('Төлөөний үг');
		expect(body).toContain('href="/en/suggestions/7"');
		expect(body).toContain('Role changed');
		expect(body).toContain('Owner');
		expect(body).toContain('href="/en/log"');
		expect(body).toContain('href="/changes.atom"');
		// Roles are few people's concern: their list is there for who asks by its address.
		expect(body).not.toContain('type=roles');
		expect(show('en', (await open('?type=roles')).data).body).toMatch(
			/type=roles"[^>]*aria-current="page"/
		);
	});

	it('shows the import the dictionary began with as one line, and says nothing changed since', async () => {
		const { data } = await open();
		expect(data.events).toEqual([]);
		expect(data.foundation).toMatchObject({ count: 3, actor: { id: 1 } });
		const en = show('en', data).body;
		// Of the three one is a spelling marked wrong, which is no word.
		expect(en).toContain('The dictionary began with 2 words');
		expect(en).toContain('Changes made since then show here.');
		expect(en).toContain(`href="/en/log?before=${data.foundation!.last + 1}"`);
		expect(en).not.toContain('No changes yet');
		expect(show('mn-MN', data).body).toContain('Толь 2 үгтэй эхэлсэн');
		expect(show('mn-Mong', data).body).toContain(
			'<span class="vh" lang="mn-Cyrl">Толь 2 үгтэй эхэлсэн</span>'
		);
	});

	it('counts the words it began with, not the wrong spellings, and lists the reviews they came with', async () => {
		await clear(db);
		await seedReal(db, [3230, 46526, 46541, 4786]);
		const { data } = await open();
		expect(data.foundation).toMatchObject({ count: 4, words: 2, rejected: 2 });
		expect(data.reviews.length).toBeGreaterThan(0);
		expect(data.reviews.every((r) => r.date <= dayOf(data.foundation!.at))).toBe(true);
		expect(data.reviews.reduce((n, r) => n + r.count, 0)).toBeGreaterThanOrEqual(2);
		const en = show('en', data).body;
		expect(en).toContain('The dictionary began with 2 words');
		expect(en).toContain('Reviewed before the start');
		expect(en).toMatch(/Reviewed \d+ entr(y|ies)/);
		expect(en).toContain('href="/en/u/1"');
		expect(show('mn-MN', data).body).toContain('Эхлэхээс өмнө хянасан');
		const bichig = show('mn-Mong', data).body;
		expect(bichig).toContain('<span class="vh" lang="mn-Cyrl">Эхлэхээс өмнө хянасан</span>');
		expect(bichig).not.toMatch(RAW_INVISIBLE);
		expect(skippedHeading(bichig)).toBeNull();
	});

	it('says so when a kind has no changes yet, without the import', async () => {
		const { data } = await open('?type=suggestions');
		expect(data.foundation).toBeNull();
		expect(show('en', data).body).toContain('No changes yet');
		expect(show('mn-MN', data).body).toContain('Өөрчлөлт хараахан алга');
	});

	it('offers the older changes when there are more', async () => {
		const entry = (await getEntry(db, 3230))!;
		for (let i = 0; i < 31; i++) {
			await changeEntry(db, {
				type: 'word.edit',
				actor: 1,
				id: 3230,
				doc: { ...entry.word, unstableN: i % 2 === 0 ? true : undefined }
			});
		}
		const { data } = await open();
		expect(data.events).toHaveLength(30);
		expect(data.next).toBe(data.events.at(-1)!.id);
		expect(show('en', data).body).toContain(`href="/en/changes?before=${data.next}"`);
		const older = (await open(`?type=entries&before=${data.next}`)).data;
		const page = show('en', older);
		expect(page.body).toContain('Newest');
		expect(page.head).toContain('noindex');
	});

	it('is in bichig on the bichig site and in Cyrillic on the Cyrillic site', async () => {
		await happen();
		const { data } = await open();
		const bichig = show('mn-Mong', data);
		expect(bichig.head).toContain('<title>Сүүлийн өөрчлөлт · Гэгэ толь</title>');
		expect(bichig.body).toMatch(/class="events v[ "]/);
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Сүүлийн өөрчлөлт</span>');
		expect(bichig.body).toContain('href="/changes?type=suggestions"');
		expect(bichig.body).toContain('href="/w/46526"');
		const cyrillic = show('mn-MN', data).body;
		expect(cyrillic).toContain('Сүүлийн өөрчлөлт');
		expect(cyrillic).toContain('href="/mn/changes?type=entries"');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = show(locale, data);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
			expect(head, locale).not.toMatch(RAW_INVISIBLE);
		}
	});

	it("goes down its headings one level at a time, each day under the page's h1", async () => {
		await happen();
		const { data } = await open();
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { body } = show(locale, data);
			expect(skippedHeading(body), locale).toBeNull();
			expect(body, locale).toMatch(/<h2[\s>]/);
		}
	});
});
