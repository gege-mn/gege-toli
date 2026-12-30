import { isRedirect } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { waitingFor } from './editorial/pages.ts';
import { insertSuggestion } from './editorial/suggestions.ts';
import { checkedToday, lastConfirmed, UNCHECKED, uncheckedFrom } from './editorial/unchecked.ts';
import { insertRows } from './db.ts';
import { latestDefinition, planVersion } from './definitions.ts';
import { getEntry } from './entries.ts';
import { transact } from './events.ts';
import * as lists from './lists.ts';
import { freshDb } from './test/db.ts';
import { fakeFiles } from './test/page.ts';
import { routeEvent } from './test/route.ts';
import { madeUp, putDefinitions, putWords, seedReal } from './test/words.ts';

// What each public page asks the database, and how SQLite finds it: a page
// anyone may open never reads its way through the words, the log or the
// search keys.

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedReal(db, [3230, 4786, 46526, 46541, 1, 45355, 709]);
	await putWords(db, [
		madeUp(100001, 'dalai', { cyrillic: ['Далай'], names: ['person'], bearers: 40 }),
		madeUp(100002, 'dalai', { cyrillic: ['Далай'], names: ['country'], code: 'FR' }),
		madeUp(100003, 'dalai', { cyrillic: ['Далай'], names: ['city'], within: { city: [100002] } }),
		madeUp(100004, 'aq-a degüü', { cyrillic: ['ах дүү'], kind: 'pair' })
	]);
	await putDefinitions(db, [
		{
			n: 1,
			cyrillic: ['ийм'],
			words: [3230],
			senses: [{ text: 'энэ мэт', phrases: [{ text: 'ах дүү' }] }]
		}
	]);
	await transact(db, async () => {
		const before = (await latestDefinition(db, 1))!;
		const next = { ...before, version: 2, writers: [1], senses: [{ text: 'өөр' }] };
		const { event, statements } = await planVersion(db, before, next, {
			actor: 1,
			wordId: 3230,
			reason: 'r'
		});
		return { events: [event], statements: ([e]) => statements(e), result: null };
	});
	await db.batch(insertRows(db, 'day_words', ['n', 'word_id'], [[0, 3230]]));
	const entry = await getEntry(db, 3230);
	const proposal = JSON.stringify(entry?.word);
	await insertSuggestion(
		db,
		{ id: 1, kind: 'edit', actor: 1, word_id: 3230, proposal },
		'2026-11-28T00:00:00.000Z'
	).run();
});
afterAll(() => dispose());

type Load = (event: never) => unknown;
const LOADS = import.meta.glob<{ load?: Load; GET?: Load }>([
	'/src/routes/**/+page.server.ts',
	'/src/routes/**/+server.ts'
]);

const q = encodeURIComponent;
const NAMED = { file: '/names/[of]/+page.server.ts' };
const PAGES: { path: string; file: string; params?: Record<string, string> }[] = [
	{ path: '/', file: '/+page.server.ts' },
	{ path: `/search?q=${q('ийм')}`, file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('нэг хоёр')}`, file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('байхгүйүг')}`, file: '/search/+page.server.ts' },
	{ path: '/search?q=eimu', file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('ᠡᠢ')}`, file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('ийм')}&in=people`, file: '/search/+page.server.ts' },
	{ path: '/names', file: '/names/+page.server.ts' },
	...['person', 'country', 'city'].map((of) => ({
		path: `/names/${of}`,
		...NAMED,
		params: { of }
	})),
	{ path: `/names/person?letter=${q('Д')}`, ...NAMED, params: { of: 'person' } },
	{ path: `/names/person?letter=${q('Д')}&from=100001`, ...NAMED, params: { of: 'person' } },
	{ path: '/kinds/pair', file: '/kinds/[kind]/+page.server.ts', params: { kind: 'pair' } },
	{ path: '/abbreviations', file: '/abbreviations/+page.server.ts' },
	{ path: `/api/suggest?q=${q('ий')}`, file: '/api/suggest/+server.ts' },
	{ path: '/api/suggest?q=eimu', file: '/api/suggest/+server.ts' },
	{ path: `/api/suggest?q=${q('ийммм')}`, file: '/api/suggest/+server.ts' },
	{ path: '/api/shelf?set=words', file: '/api/shelf/+server.ts' },
	{ path: '/api/shelf?set=words&at=3230', file: '/api/shelf/+server.ts' },
	{ path: '/api/shelf?set=people&after=3230', file: '/api/shelf/+server.ts' },
	{ path: '/api/shelf?set=words&before=3230', file: '/api/shelf/+server.ts' },
	{ path: `/s/${q('ийм')}`, file: '/s/[spelling]/+page.server.ts', params: { spelling: 'ийм' } },
	{ path: '/w/3230', file: '/w/[id]/+page.server.ts', params: { id: '3230' } },
	{ path: '/w/4786', file: '/w/[id]/+page.server.ts', params: { id: '4786' } },
	{ path: '/w/100001', file: '/w/[id]/+page.server.ts', params: { id: '100001' } },
	{ path: '/w/100002', file: '/w/[id]/+page.server.ts', params: { id: '100002' } },
	{ path: '/w/100003', file: '/w/[id]/+page.server.ts', params: { id: '100003' } },
	{ path: '/w/100004', file: '/w/[id]/+page.server.ts', params: { id: '100004' } },
	{ path: '/w/3230/history', file: '/w/[id]/history/+page.server.ts', params: { id: '3230' } },
	{ path: '/log', file: '/log/+page.server.ts' },
	{ path: '/log?before=5', file: '/log/+page.server.ts' },
	{ path: '/log/3', file: '/log/[n]/+page.server.ts', params: { n: '3' } },
	{ path: '/changes', file: '/changes/+page.server.ts' },
	{ path: '/changes?show=reviews', file: '/changes/+page.server.ts' },
	{ path: '/changes.atom', file: '/changes.atom/+server.ts' },
	{ path: '/contributors', file: '/contributors/+page.server.ts' },
	{ path: '/u/1', file: '/u/[n]/+page.server.ts', params: { n: '1' } },
	{ path: '/suggestions', file: '/suggestions/+page.server.ts' },
	{ path: '/suggestions?word=3230', file: '/suggestions/+page.server.ts' },
	{ path: '/suggestions?by=1', file: '/suggestions/+page.server.ts' },
	{ path: '/suggestions/1', file: '/suggestions/[n]/+page.server.ts', params: { n: '1' } },
	{ path: '/about', file: '/about/+page.server.ts' },
	{ path: '/sitemap.xml', file: '/sitemap.xml/+server.ts' },
	{ path: '/sitemap.xml?page=1', file: '/sitemap.xml/+server.ts' },
	{ path: '/download', file: '/download/+page.server.ts' }
];

/** Every statement sent through `to`, with what was bound to it. */
function recorded(to: D1Database) {
	const sent: { sql: string; params: unknown[] }[] = [];
	const proxy = new Proxy(to, {
		get(target, key) {
			if (key === 'prepare')
				return (sql: string) => {
					const statement = target.prepare(sql);
					const one = { sql, params: [] as unknown[] };
					sent.push(one);
					return new Proxy(statement, {
						get(s, k) {
							if (k === 'bind')
								return (...params: unknown[]) => {
									one.params = params;
									return s.bind(...params);
								};
							const value: unknown = Reflect.get(s, k);
							return typeof value === 'function' ? (value.bind(s) as unknown) : value;
						}
					});
				};
			const value: unknown = Reflect.get(target, key);
			return typeof value === 'function' ? (value.bind(target) as unknown) : value;
		}
	});
	return { proxy, sent };
}

async function asked(path: string, file: string, params?: Record<string, string>) {
	const { proxy, sent } = recorded(db);
	const { load, GET } = await LOADS[`/src/routes${file}`]();
	const event = routeEvent({ db: proxy, path, params, files: fakeFiles() });
	try {
		await (load ?? GET)?.(event as never);
	} catch (e) {
		if (!isRedirect(e)) throw e;
	}
	return plans(sent);
}

const plans = (sent: ReturnType<typeof recorded>['sent']) =>
	Promise.all(
		sent.map(async ({ sql, params: bound }) => {
			const { results } = await db
				.prepare(`EXPLAIN QUERY PLAN ${sql}`)
				.bind(...bound)
				.all<{ detail: string }>();
			return { sql: sql.replace(/\s+/g, ' '), plan: results.map((r) => r.detail) };
		})
	);

/** A whole table read row by row: not one of an index's rows, nor the one at its end. */
const FULL =
	/^SCAN (words|reviews|events|search_keys|definitions|definition_versions|day_words|w|r|e|o|a|s|d|v)\b(?! USING )/;
const LAST_ONE = /ORDER BY id DESC LIMIT 1$/;

describe('the queries of the public pages', () => {
	it.each(PAGES)('read no whole table: $path', async ({ path, file, params }) => {
		for (const { sql, plan } of await asked(path, file, params)) {
			if (LAST_ONE.test(sql)) continue;
			for (const step of plan) expect(step, sql).not.toMatch(FULL);
		}
		expect(LOADS).toHaveProperty([`/src/routes${file}`]);
	});

	it('read a shelf, and the names most people bear, in order from their indexes', async () => {
		const shelves = (await asked('/api/shelf?set=words&at=3230', '/api/shelf/+server.ts')).filter(
			({ sql }) => / ORDER BY bichig /.test(sql)
		);
		expect(shelves).toHaveLength(2);
		for (const { sql, plan } of shelves)
			expect(plan[0], sql).toMatch(
				/^SEARCH words USING INDEX words_shelf \(shelf=\? AND bichig[<>]/
			);
		const { proxy, sent } = recorded(db);
		await lists.popularNames(proxy, 5);
		await lists.namesFrom(proxy, 'Д', null, 5);
		const [popular, initial] = await plans(sent);
		expect(popular.plan).toEqual(['SCAN words USING INDEX words_borne']);
		expect(initial.plan).toEqual(['SEARCH words USING INDEX words_initial (<expr>=?)']);
		for (const { sql, plan } of shelves) expect(plan.join(), sql).not.toContain('TEMP B-TREE');
	});

	it('read the parts of the dictionary from their indexes', async () => {
		const { proxy, sent } = recorded(db);
		await lists.nameCounts(proxy);
		for (const name of ['country', 'capital', 'aimag', 'river'] as const)
			await lists.named(proxy, name);
		await lists.wordsOfKind(proxy, 'pair', 'а');
		await lists.abbreviations(proxy);
		await lists.nameLetters(proxy);
		await lists.namesFrom(proxy, 'Д', 100001, 5);
		await lists.partCounts(proxy);
		for (const { sql, plan } of await plans(sent)) {
			for (const step of plan) expect(step, sql).not.toMatch(FULL);
		}
	});

	it('count what waits for who decides, on every page they open, from indexes alone', async () => {
		const { proxy, sent } = recorded(db);
		await waitingFor(proxy, { id: 1, role: 'editor' });
		const [{ sql, plan }] = await plans(sent);
		expect(sent).toHaveLength(1);
		for (const step of plan) expect(step, sql).not.toMatch(/^SCAN (suggestions|words)(?! USING )/);
	});

	it('read the entries nobody has checked from where an editor is, along an index', async () => {
		const { proxy, sent } = recorded(db);
		for (const set of UNCHECKED) await uncheckedFrom(proxy, { from: null, set }, 5);
		for (const from of [3230, 100001, 100002]) await uncheckedFrom(proxy, { from }, 5);
		const read = (await plans(sent)).filter(({ sql }) => sql.includes("'unchecked'"));
		expect(read).toHaveLength(9);
		for (const { sql, plan } of read) {
			for (const step of plan) expect(step, sql).not.toMatch(FULL);
			expect(plan.join('\n'), sql).toMatch(/USING INDEX words_(shelf|borne|named)\b/);
		}
		const own = recorded(db);
		await lastConfirmed(own.proxy, 1);
		await checkedToday(own.proxy, 1);
		for (const { sql, plan } of await plans(own.sent)) expect(plan[0], sql).toMatch(/^SEARCH /);
	});

	it('read the entries a person reviewed in order from the index', async () => {
		const ordered = (await asked('/u/1', '/u/[n]/+page.server.ts', { n: '1' })).filter(({ sql }) =>
			/FROM reviews AS r JOIN words AS w .* ORDER BY r\.date DESC/.test(sql)
		);
		expect(ordered).toHaveLength(1);
		const [{ sql, plan }] = ordered;
		expect(plan, sql).toHaveLength(2);
		expect(plan[0], sql).toMatch(/^SEARCH r USING COVERING INDEX reviews_actor /);
		expect(plan[1], sql).toMatch(/^SEARCH w USING INTEGER PRIMARY KEY /);
	});

	it('read the sitemap’s index from an index alone', async () => {
		const [{ plan }] = await asked('/sitemap.xml', '/sitemap.xml/+server.ts');
		expect(plan[0]).toBe('SCAN words USING COVERING INDEX words_updated');
	});
});
