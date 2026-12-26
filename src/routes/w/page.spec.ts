import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { as, CARA, ED, reset, REV } from '#lib/server/editorial/test/fixtures.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
import { madeUp, putWords } from '#lib/server/test/words.ts';
import type { SessionUser } from '#lib/session.ts';
import { localize, locales, type Locale } from '#lib/shell/locale.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading, unhyphenated } from '#lib/testing/render.ts';
import { load } from './[id]/+page.server.ts';
import Page from './[id]/+page.svelte';

const reviews = [{ by: 1, date: '2026-11-28', basis: 'reviewed' }] as const;
const UNCHECKED = 1;
const CHECKED = 2;
const SEVERAL = 3;
const REJECTED = 4;
const WORDS = [
	madeUp(UNCHECKED, 'aγula', { cyrillic: ['уул'], en: 'mountain', pos: ['noun'] }),
	madeUp(CHECKED, 'nom', { cyrillic: ['ном'], status: 'checked', reviews: [...reviews] }),
	madeUp(SEVERAL, 'ger', { cyrillic: ['гэр', 'гэрийн'] }),
	madeUp(REJECTED, 'gar', {
		cyrillic: ['гэр'],
		status: 'rejected',
		reviews: [...reviews],
		replacedBy: SEVERAL
	})
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	await putWords(db, WORDS);
});

async function show(id: number, user: SessionUser | null = null, locale: Locale = 'en') {
	const path = `/w/${id}`;
	const { event } = pageEvent(path, { db, locale, user, params: { id: String(id) } });
	const data = { ...(await load(event)), user, waiting: null };
	return renderIn(locale, Page, { data } as never, { path, routeId: '/w/[id]', data });
}

describe('an entry', () => {
	it('stands under its word in every language, with nothing invisible of its own', async () => {
		for (const locale of locales) {
			for (const { id } of WORDS) {
				const { head, body } = await show(id, null, locale);
				expect(body.match(/<h1[\s>]/g), `${locale} ${id}`).toHaveLength(1);
				expect(skippedHeading(body)).toBeNull();
				expect(head + body).not.toMatch(RAW_INVISIBLE);
			}
			expect(unhyphenated((await show(UNCHECKED, null, locale)).body)).toContain('уул');
		}
	});

	it('is changed by a suggestion, but for one that leads to the right spelling', async () => {
		for (const user of [null, as(CARA), as(REV)]) {
			for (const locale of locales) {
				const { body } = await show(CHECKED, user, locale);
				expect(body).toContain(`href="${localize('/w/2/suggest', locale)}"`);
				expect(body).not.toContain('/admin/entry/');
				expect(body).not.toContain('/review?tab=unchecked');
			}
			const { body } = await show(REJECTED, user);
			expect(body).not.toContain('/suggest"');
			expect(body).toContain('href="/en/w/3"');
		}
	});

	it('is changed at once by an editor, who can check it in the queue while nobody has', async () => {
		for (const locale of locales) {
			const edit = (id: number) => `href="${localize(`/admin/entry/${id}`, locale)}"`;
			const queue = `href="${localize('/review', locale)}?tab=`;
			const unchecked = (await show(UNCHECKED, as(ED), locale)).body;
			expect(unchecked).toContain(edit(UNCHECKED));
			expect(unchecked).toContain(`${queue}unchecked&amp;at=${UNCHECKED}"`);
			expect(unchecked).not.toContain('/suggest"');
			// What may be several words waits in a part of its own, newest first.
			expect((await show(SEVERAL, as(ED), locale)).body).toContain(
				`${queue}split&amp;before=${SEVERAL + 1}"`
			);
			for (const id of [CHECKED, REJECTED]) {
				const { body } = await show(id, as(ED), locale);
				expect(body).toContain(edit(id));
				expect(body).not.toContain(queue);
			}
		}
	});
});
