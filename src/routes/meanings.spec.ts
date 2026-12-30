import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { REASONS } from '#lib/content/reasons.ts';
import type { DefinitionProposal, Sense } from '#lib/definitions.ts';
import { reasonsFor } from '#lib/editorial/words.ts';
import type { Locale } from '#lib/paraglide/runtime.js';
import { changeDefinition, openDefinitionSuggestion } from '#lib/server/editorial/index.ts';
import { as, CARA, CARL, ED, EVE, reset } from '#lib/server/editorial/test/fixtures.ts';
import { act, dataOf, load, seedReal, type Answer } from '#lib/server/editorial/test/route.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { putDefinitions } from '#lib/server/test/words.ts';
import { localize } from '#lib/shell/locale.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading } from '#lib/testing/render.ts';
import * as changesPage from './changes/+page.server.ts';
import ChangesPage from './changes/+page.svelte';
import * as logPage from './log/[n]/+page.server.ts';
import LogPage from './log/[n]/+page.svelte';
import * as reviewPage from './review/+page.server.ts';
import ReviewPage from './review/+page.svelte';
import * as listPage from './suggestions/+page.server.ts';
import ListPage from './suggestions/+page.svelte';
import * as onePage from './suggestions/[n]/+page.server.ts';
import OnePage from './suggestions/[n]/+page.svelte';
import * as historyPage from './w/[id]/history/+page.server.ts';
import HistoryPage from './w/[id]/history/+page.svelte';

// What people suggest and change of meanings, on the pages where entries' changes are shown.

const TSAAS = 45355;
const LOCALES: Locale[] = ['mn-Mong', 'mn-MN', 'en'];
const words = (n: number) => Array.from({ length: n }, (_, i) => `үг${i + 1}`).join(' ');
const LONG = `${words(60)} цагаан ${words(60)}`;
const SENSES: Sense[] = [
	{ text: 'бичих материал', examples: ['цаас хайчлах'] },
	{ text: LONG, phrases: [{ text: 'цаас шиг', meaning: 'маш нимгэн' }] }
];
const EDITED: Sense[] = [SENSES[0], { ...SENSES[1], text: LONG.replace('цагаан', 'улаан') }];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	for (const table of ['limits', 'definition_versions', 'definitions'])
		await db.prepare(`DELETE FROM ${table}`).run();
	await seedReal(db, [TSAAS]);
	await putDefinitions(db, [{ n: 2, cyrillic: ['цаас'], words: [TSAAS], senses: SENSES }]);
});

const editor = as(ED);
const suggest = (proposal: DefinitionProposal, by = CARA) =>
	openDefinitionSuggestion(db, as(by), { wordId: TSAAS, proposal, evidence: 'I say it so.' });

const show = (
	locale: Locale,
	Page: unknown,
	data: unknown,
	path: string,
	routeId: string,
	form: unknown = null
) => {
	const { body } = renderIn(locale, Page as never, { data, form } as never, {
		path: localize(path, locale),
		routeId
	});
	expect(body).not.toMatch(RAW_INVISIBLE);
	expect(skippedHeading(body), `${locale} ${path}`).toBeNull();
	return body;
};

type One = import('./suggestions/[n]/$types').PageServerData;
const at = (n: number) => ({ path: `/suggestions/${n}`, params: { n: String(n) } });
const one = async (n: number, user = editor) =>
	dataOf<One>(await load(onePage, { db, ...at(n), user }));
const showOne = (data: One, locale: Locale = 'en') =>
	show(locale, OnePage, data, `/suggestions/${data.view.suggestion.id}`, '/suggestions/[n]');

/** What is marked as added and as taken out. */
const marked = (body: string) =>
	Object.fromEntries(
		['ins', 'del'].map((tag) => [
			tag,
			[...body.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map(([, inner]) =>
				inner
					.replace(/<span class="vh[^>]*>[^<]*<\/span>/, '')
					.replace(/<[^>]*>/g, '')
					.trim()
			)
		])
	);
const redirected = (a: Answer) => {
	if (a.kind !== 'redirect') throw new Error(`expected a redirect, got ${JSON.stringify(a)}`);
	return a.location;
};

describe('a suggested meaning', () => {
	it('shows what it changes in a long text, and all of the text', async () => {
		const s = await suggest({ n: 2, senses: EDITED });
		const data = await one(s.id);
		for (const locale of LOCALES) {
			const body = showOne(data, locale);
			expect(marked(body), locale).toEqual({ ins: ['улаан'], del: ['цагаан'] });
			expect(body, locale).toContain(words(60));
			expect(body, locale).toContain('цаас');
		}
		const body = showOne(data);
		expect(body).toContain('Change to a meaning');
		expect(body).toContain('Meanings left as they are: 1');
		expect(body).toContain('Phrases left as they are: 1');
		expect(body).toContain('I say it so.');
	});

	it('is shown whole where it is new, and as it was where it is to be taken out', async () => {
		const added = showOne(await one((await suggest({ senses: [{ text: 'мөнгө' }] })).id));
		expect(added).toContain('New meaning');
		expect(added).toContain('мөнгө');
		expect(marked(added)).toEqual({ ins: [], del: [] });
		const out = showOne(await one((await suggest({ n: 2, senses: [] })).id));
		expect(out).toContain('Take out the meaning');
		expect(marked(out).del).toContain('бичих материал');
		expect(marked(out).ins).toEqual([]);
	});

	it('is compared with both once it is stale, and accepted against what stands now', async () => {
		const s = await suggest({ n: 2, senses: EDITED });
		const now = [{ ...SENSES[0], text: 'бичих, зурах материал' }, SENSES[1]];
		await changeDefinition(db, as(EVE), {
			wordId: TSAAS,
			proposal: { n: 2, senses: now },
			version: 1,
			reason: 'Also for drawing'
		});
		const data = await one(s.id);
		const body = showOne(data);
		expect(body).toContain('Against how it was');
		expect(body).toContain('Against how it is now');
		expect(marked(body).del).toContain(', зурах');
		expect(body).toContain('name="version" value="2"');
		const accept = (form: Record<string, string>) =>
			act(onePage, 'accept', { db, ...at(s.id), user: editor, form: { confirm: '1', ...form } });
		expect(await accept({})).toMatchObject({ kind: 'fail', status: 409 });
		expect(redirected(await accept({ version: '2' }))).toMatch(/done=accepted$/);
		// Its events are told by name.
		expect(showOne(await one(s.id))).toContain('Meaning changed');
	});

	it('is refused for the reasons that a meaning can have, and a spelling for its own', async () => {
		const hidden = (kind: 'definition' | 'edit') =>
			REASONS.filter((r) => !reasonsFor(kind).includes(r)).map((r) => r.code);
		expect(hidden('edit')).toEqual(['wrong-meaning']);
		expect(hidden('definition').toSorted()).toEqual([
			'contradicts-confirmed',
			'incorrect',
			'machine-generated',
			'not-a-word'
		]);
		const body = showOne(await one((await suggest({ n: 2, senses: EDITED })).id));
		expect(body).toContain('<option value="wrong-meaning"');
		expect(body).toContain('<option value="copied"');
		expect(body).not.toContain('<option value="not-a-word"');
	});

	it('is decided without its text being given for the reason, on its page and in the queue', async () => {
		const s = await suggest({ n: 2, senses: EDITED });
		const said = `It should say: ${EDITED[1].text}`;
		const queue = { db, path: `/review?n=${s.id}`, user: editor };
		const own = { db, ...at(s.id), user: editor };
		const data = [await load(onePage, own), await load(reviewPage, queue)].map((a) => dataOf(a));
		const decided = { confirm: '1', words: said };
		for (const [action, form] of [
			['accept', decided],
			['reject', { ...decided, code: 'wrong-meaning' }]
		] as const) {
			const refusals = [
				await act(onePage, action, { ...own, form }),
				await act(reviewPage, action, { ...queue, form: { ...form, n: String(s.id) } })
			].map((a) => {
				expect(a).toMatchObject({ kind: 'fail', data: { action, errors: { words: 'quotes' } } });
				return (a as Extract<Answer, { kind: 'fail' }>).data;
			});
			const bodies = [
				show('en', OnePage, data[0], own.path, '/suggestions/[n]', refusals[0]),
				show('en', ReviewPage, data[1], queue.path, '/review', refusals[1])
			];
			for (const body of bodies)
				expect(body.match(/Give the reason without copying the meaning\./g)).toHaveLength(1);
		}
	});

	it('stands in the list under its word, with what it would say', async () => {
		await suggest({ n: 2, senses: EDITED });
		await suggest({ senses: [{ text: `${LONG} бас` }] }, CARL);
		const data = dataOf(await load(listPage, { db, path: '/suggestions' }));
		for (const locale of LOCALES) {
			const body = show(locale, ListPage, data, '/suggestions', '/suggestions');
			expect(body, locale).toContain('цаас');
			expect(body, locale).toContain('бичих материал');
			expect(body, locale).not.toContain(LONG);
		}
	});

	it('waits in the queue under its word, and is decided there', async () => {
		const s = await suggest({ n: 2, senses: EDITED });
		type Review = import('./review/$types').PageServerData;
		const data = dataOf<Review>(
			await load(reviewPage, { db, path: `/review?n=${s.id}`, user: editor })
		);
		for (const locale of LOCALES) {
			const body = show(locale, ReviewPage, data, `/review?n=${s.id}`, '/review');
			expect(body, locale).toContain('цаас');
			expect(marked(body), locale).toEqual({ ins: ['улаан'], del: ['цагаан'] });
			expect(body, locale).toContain('value="wrong-meaning"');
		}
	});
});

describe('a meaning that changed', () => {
	const change = (senses: Sense[], version: number) =>
		changeDefinition(db, editor, {
			wordId: TSAAS,
			proposal: { n: 2, senses },
			version,
			reason: 'As people say it'
		});

	it('is among the changes and in the entry’s history, cut to what changed', async () => {
		await change(EDITED, 1);
		await change([], 2);
		await change(SENSES.slice(0, 1), 3);
		const [changes, history] = [
			await load(changesPage, { db, path: '/changes' }),
			await load(historyPage, {
				db,
				path: `/w/${TSAAS}/history`,
				params: { id: String(TSAAS) }
			})
		].map((a) => dataOf(a));
		for (const locale of LOCALES)
			for (const body of [
				show(locale, ChangesPage, changes, '/changes', '/changes'),
				show(locale, HistoryPage, history, `/w/${TSAAS}/history`, '/w/[id]/history')
			]) {
				expect(marked(body).ins, locale).toContain('улаан');
				expect(body, locale).not.toContain(words(60));
				expect(body, locale).toContain('As people say it');
			}
		const body = show('en', ChangesPage, changes, '/changes', '/changes');
		for (const label of ['Meaning changed', 'Meaning taken out']) expect(body).toContain(label);
	});

	it('is whole on its page of the log', async () => {
		await change(EDITED, 1);
		const row = await db
			.prepare("SELECT id FROM events WHERE type = 'definition.edit'")
			.first<{ id: number }>();
		const n = String(row!.id);
		const data = dataOf(await load(logPage, { db, path: `/log/${n}`, params: { n } }));
		for (const locale of LOCALES) {
			const body = show(locale, LogPage, data, `/log/${n}`, '/log/[n]');
			expect(marked(body), locale).toMatchObject({ ins: ['улаан'], del: ['цагаан'] });
			expect(body, locale).toContain(words(60));
		}
	});
});
