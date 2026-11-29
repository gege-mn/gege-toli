import { isRedirect } from '@sveltejs/kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { insertSuggestion } from './editorial/suggestions.ts';
import { getEntry } from './entries.ts';
import { freshDb } from './test/db.ts';
import { fakeFiles } from './test/page.ts';
import { routeEvent } from './test/route.ts';
import { seedReal } from './test/words.ts';

// What each public page asks the database, and how SQLite finds it: a page
// anyone may open never reads its way through the words, the log or the
// search keys.

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedReal(db, [3230, 4786, 46526, 46541, 1, 45355, 709]);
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
const PAGES: { path: string; file: string; params?: Record<string, string> }[] = [
	{ path: '/', file: '/+page.server.ts' },
	{ path: `/search?q=${q('ийм')}`, file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('нэг хоёр')}`, file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('байхгүйүг')}`, file: '/search/+page.server.ts' },
	{ path: '/search?q=eimu', file: '/search/+page.server.ts' },
	{ path: `/search?q=${q('ᠡᠢ')}`, file: '/search/+page.server.ts' },
	{ path: `/api/suggest?q=${q('ий')}`, file: '/api/suggest/+server.ts' },
	{ path: '/api/suggest?q=eimu', file: '/api/suggest/+server.ts' },
	{ path: `/s/${q('ийм')}`, file: '/s/[spelling]/+page.server.ts', params: { spelling: 'ийм' } },
	{ path: '/w/3230', file: '/w/[id]/+page.server.ts', params: { id: '3230' } },
	{ path: '/w/4786', file: '/w/[id]/+page.server.ts', params: { id: '4786' } },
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
	return Promise.all(
		sent.map(async ({ sql, params: bound }) => {
			const { results } = await db
				.prepare(`EXPLAIN QUERY PLAN ${sql}`)
				.bind(...bound)
				.all<{ detail: string }>();
			return { sql: sql.replace(/\s+/g, ' '), plan: results.map((r) => r.detail) };
		})
	);
}

/** A whole table read row by row: not one of an index's rows, nor the one at its end. */
const FULL = /^SCAN (words|events|search_keys|w|e|o|a|s)\b(?! USING )/;
const LAST_ONE = /ORDER BY id DESC LIMIT 1$/;

describe('the queries of the public pages', () => {
	it.each(PAGES)('read no whole table: $path', async ({ path, file, params }) => {
		for (const { sql, plan } of await asked(path, file, params)) {
			if (LAST_ONE.test(sql)) continue;
			for (const step of plan) expect(step, sql).not.toMatch(FULL);
		}
		expect(LOADS).toHaveProperty([`/src/routes${file}`]);
	});

	it('read the latest rulings, and a person’s, in order from the index', async () => {
		const ordered = [
			...(await asked('/', '/+page.server.ts')),
			...(await asked('/u/1', '/u/[n]/+page.server.ts', { n: '1' }))
		].filter(({ sql }) => /ORDER BY json_extract\(doc, '\$\.review\.date'\) DESC/.test(sql));
		expect(ordered).toHaveLength(2);
		for (const { sql, plan } of ordered) {
			expect(plan, sql).toHaveLength(1);
			expect(plan[0], sql).toMatch(/^SEARCH words USING INDEX words_(status|review_by) /);
		}
	});

	it('read the sitemap’s index from an index alone', async () => {
		const [{ plan }] = await asked('/sitemap.xml', '/sitemap.xml/+server.ts');
		expect(plan[0]).toBe('SCAN words USING COVERING INDEX words_updated');
	});
});
