import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as atomGET } from '../../routes/changes.atom/+server';
import { GET as robotsGET } from '../../routes/robots.txt/+server';
import { GET as sitemapGET } from '../../routes/sitemap.xml/+server';
import type { Word } from '../words';
import { all, run } from './db';
import { appendEvents, recentWordChanges } from './events';
import { authorName, FEED_SIZE, SITEMAP_ENTRIES, xml } from './feeds';
import { freshDb } from './test/db';
import { putWords, realWords } from './test/words';

const ORIGIN = 'https://toli.example';
const words = realWords([26027, 3230, 4786, 10579, 11255, 31913]);
const byId = new Map(words.map((w) => [w.id, w]));
const doc = (id: number) => byId.get(id) as Word;
/** No entry is numbered between these: the first word list ends at one, all since start at the other. */
const GAP = [53_651, 100_001];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, words);
	// Far past the first sitemap, and later than the rest.
	await putWords(db, [{ ...doc(26027), id: 2 * SITEMAP_ENTRIES + 7 }], '2026-11-28T09:00:00.000Z');
	await putWords(
		db,
		GAP.map((id) => ({ ...doc(26027), id }))
	);
	await run(
		db,
		`INSERT INTO users (id, role, name, display, created_at) VALUES
		(1, 'owner', ?, 'named', '2026-11-27T00:00:00.000Z'),
		(2, 'contributor', ?, 'numbered', '2026-11-27T00:00:00.000Z')`,
		JSON.stringify({
			bichig: { given: 'ᠪᠠᠲᠤ', father: 'ᠭᠠᠨ' },
			cyrillic: { given: 'Бат', father: 'Ган' },
			latin: { given: 'Bat', father: 'Gan' }
		}),
		JSON.stringify({ bichig: { given: 'ᠪᠣᠯᠣᠷ', father: 'ᠳᠣᠷᠵᠢ' } })
	);
});
afterAll(() => dispose());

const event = (path: string) => {
	const url = new URL(ORIGIN + path);
	return {
		url,
		request: new Request(url),
		platform: { env: { DB: db, ORIGIN: ORIGIN + '/' } }
	} as never;
};

describe('xml', () => {
	it('escapes markup and drops what XML cannot hold', () => {
		expect(xml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&apos;&lt;/a&gt;');
		expect(xml('a\u0000b\u0008c\uFFFEd\uD800e')).toBe('abcde');
		expect(xml('гэр\n\tᠭᠡᠷ')).toBe('гэр\n\tᠭᠡᠷ');
	});
});

describe('GET /changes.atom', () => {
	const feed = async () => {
		const response = await atomGET(event('/changes.atom'));
		return { response, body: await response.text() };
	};

	it('is a valid empty feed before anything changed', async () => {
		const { response, body } = await feed();
		expect(response.headers.get('content-type')).toBe('application/atom+xml; charset=utf-8');
		expect(response.headers.get('cache-control')).toMatch(/^public, max-age=\d+$/);
		expect(body).toMatch(
			/^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom">/
		);
		expect(body).toContain(`<id>${ORIGIN}/changes.atom</id>`);
		expect(body).toContain(
			`<link rel="self" type="application/atom+xml" href="${ORIGIN}/changes.atom"/>`
		);
		expect(body).toContain('<updated>1970-01-01T00:00:00.000Z</updated>');
		expect(body).not.toContain('<entry>');
		expect(body.trimEnd().endsWith('</feed>')).toBe(true);
	});

	it('lists changes to entries newest first, in Cyrillic and English, without imports', async () => {
		await appendEvents(db, [
			{
				actor: 1,
				type: 'word.import',
				wordId: 26027,
				data: { doc: doc(26027) },
				at: '2026-11-27T00:00:00.000Z'
			},
			{
				actor: 1,
				type: 'word.create',
				wordId: 3230,
				data: { doc: doc(3230) },
				at: '2026-11-28T01:00:00.000Z'
			},
			{
				actor: 2,
				type: 'suggestion.open',
				wordId: 3230,
				data: { kind: 'edit', proposal: {} },
				at: '2026-11-28T01:30:00.000Z'
			},
			{
				actor: 2,
				type: 'word.edit',
				wordId: 10579,
				data: { doc: { ...doc(10579), cyrillic: ['найм, ес', 'найм'] }, version: 2 },
				reason: 'a < b & "c"',
				at: '2026-11-28T02:00:00.000Z'
			},
			{
				actor: 1,
				type: 'word.split',
				wordId: 31913,
				data: { doc: doc(31913), into: 60000 },
				at: '2026-11-28T03:00:00.000Z'
			}
		]);
		const { body } = await feed();
		const entries = body.split('<entry>').slice(1);
		expect(entries.length).toBe(3);
		expect(body).toContain('<updated>2026-11-28T03:00:00.000Z</updated>');
		const [split, edit, create] = entries;
		expect(split).toContain('<title>Салгасан: сая · Split: say-a</title>');
		expect(split).toContain(`Шинэ үг · New entry: ${ORIGIN}/w/60000`);
		expect(split).toContain('<id>https://toli.example/log/5</id>');
		expect(edit).toContain('<title>Зассан: найм, ес; найм · Edited: nai3ma</title>');
		expect(edit).toContain('Шалтгаан · Reason: a &lt; b &amp; &quot;c&quot;');
		expect(edit).toContain('<author><name>№ 2</name><uri>https://toli.example/u/2</uri></author>');
		expect(edit).toContain(doc(10579).bichig);
		expect(edit).toContain('Шалгасан · Checked');
		expect(create).toContain('<title>Шинэ үг нэмсэн: ийм · Added: eimü</title>');
		expect(create).toContain('<author><name>Бат Ган · Bat Gan</name>');
		for (const e of entries) {
			const id = /<link[^>]* hreflang="mn-Mong" href="https:\/\/toli\.example\/w\/(\d+)"\/>/.exec(
				e
			)?.[1];
			expect(e).toContain(`hreflang="mn-MN" href="${ORIGIN}/mn/w/${id}"`);
			expect(e).toContain(`hreflang="en" href="${ORIGIN}/en/w/${id}"`);
		}
	});

	it('holds at most a page of changes', async () => {
		await appendEvents(
			db,
			Array.from({ length: FEED_SIZE + 5 }, (_, i) => ({
				actor: 1,
				type: 'word.edit' as const,
				wordId: 3230,
				data: { doc: doc(3230), version: i + 2 }
			}))
		);
		const { body } = await feed();
		expect(body.split('<entry>').length - 1).toBe(FEED_SIZE);
	});
});

describe('a changed definition in the feed', () => {
	it('is said to have changed, by the entry it is of, and never what it says', async () => {
		const data = { n: 7, version: 2, sha256: 'f'.repeat(64) };
		await appendEvents(db, [
			{ actor: 1, type: 'definition.edit', wordId: 3230, data, reason: 'r' },
			{ actor: 1, type: 'definition.remove', wordId: 4786, data: { ...data, version: 3 } }
		]);
		const { items } = await recentWordChanges(db, { limit: 2 });
		expect(items.map((e) => e.type)).toEqual(['definition.remove', 'definition.edit']);
		const body = await (await atomGET(event('/changes.atom'))).text();
		const [removed, edited] = body.split('<entry>').slice(1);
		expect(removed).toContain(`${ORIGIN}/w/4786`);
		expect(edited).toContain(`${ORIGIN}/w/3230`);
		expect(edited).toMatch(/<title>[^<]+: ийм · [^<]+: eimü<\/title>/);
		expect(edited).not.toContain('undefined');
		expect(edited).not.toContain('definition.edit');
	});
});

describe('recentWordChanges', () => {
	it('pages the changes newest first, across their types', async () => {
		const first = await recentWordChanges(db, { limit: 3 });
		expect(first.items.map((e) => e.type)).toEqual([
			'definition.remove',
			'definition.edit',
			'word.edit'
		]);
		const ids: number[] = [];
		for (let before: number | null = null; ;) {
			const p = await recentWordChanges(db, { limit: 7, before });
			ids.push(...p.items.map((e) => e.id));
			if (p.next === null) break;
			before = p.next;
		}
		const want = (
			await all<{ id: number }>(
				db,
				"SELECT id FROM events WHERE type NOT IN ('word.import', 'suggestion.open') ORDER BY id DESC"
			)
		).map((r) => r.id);
		expect(ids).toEqual(want);
		expect(want.length).toBe(FEED_SIZE + 10);
	});
});

describe('authorName', () => {
	it('names by Cyrillic, else bichig, with Latin; or by number', () => {
		const name = (n: object) => JSON.stringify(n);
		expect(
			authorName({ id: 3, display: 'named', name: name({ bichig: { given: 'ᠪᠠᠲᠤ' } }) }, 3)
		).toBe('ᠪᠠᠲᠤ');
		expect(
			authorName({ id: 3, display: 'numbered', name: name({ bichig: { given: 'ᠪᠠᠲᠤ' } }) }, 3)
		).toBe('№ 3');
		expect(authorName(undefined, 9)).toBe('№ 9');
	});
});

describe('GET /sitemap.xml', () => {
	const get = async (path: string) => {
		const response = await sitemapGET(event(path));
		return { response, body: await response.text() };
	};
	const far = 2 * SITEMAP_ENTRIES + 7;
	const live = [...words.filter((w) => w.status !== 'rejected').map((w) => w.id), far, ...GAP];
	const pageOf = (id: number) => Math.floor((id - 1) / SITEMAP_ENTRIES) + 1;
	const pages = [...new Set(live.map(pageOf))].sort((a, b) => a - b);
	const locs = (body: string) => [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

	it('indexes a sitemap for each range of numbers that holds a live entry', async () => {
		const { response, body } = await get('/sitemap.xml');
		expect(response.headers.get('content-type')).toBe('application/xml; charset=utf-8');
		expect(body).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
		expect(locs(body)).toEqual(pages.map((p) => `${ORIGIN}/sitemap.xml?page=${p}`));
		expect(body).toContain(
			`<sitemap><loc>${ORIGIN}/sitemap.xml?page=${pageOf(far)}</loc><lastmod>2026-11-28T09:00:00.000Z</lastmod></sitemap>`
		);
	});

	it('passes over the numbers no entry has', async () => {
		const { body } = await get('/sitemap.xml');
		const [last, next] = GAP.map(pageOf);
		const at = locs(body).indexOf(`${ORIGIN}/sitemap.xml?page=${last}`);
		expect(at).toBeGreaterThan(0);
		expect(locs(body).slice(at + 1)).toEqual([`${ORIGIN}/sitemap.xml?page=${next}`]);
		for (const page of [last + 1, next - 1]) {
			await expect(get(`/sitemap.xml?page=${page}`)).rejects.toMatchObject({ status: 404 });
		}
	});

	it('lists every live entry in its three languages, bichig the default', async () => {
		const seen: string[] = [];
		for (const p of pages) {
			const { body } = await get(`/sitemap.xml?page=${p}`);
			expect(body).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
			seen.push(...locs(body));
		}
		expect(seen).toEqual(
			[...live]
				.sort((a, b) => a - b)
				.flatMap((id) => [`${ORIGIN}/w/${id}`, `${ORIGIN}/mn/w/${id}`, `${ORIGIN}/en/w/${id}`])
		);
		const id = Math.min(...live);
		const { body } = await get(`/sitemap.xml?page=${pageOf(id)}`);
		const links =
			`<xhtml:link rel="alternate" hreflang="mn-Mong" href="${ORIGIN}/w/${id}"/>` +
			`<xhtml:link rel="alternate" hreflang="mn-MN" href="${ORIGIN}/mn/w/${id}"/>` +
			`<xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}/en/w/${id}"/>` +
			`<xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/w/${id}"/>`;
		for (const prefix of ['', '/mn', '/en']) {
			expect(body).toContain(
				`<url><loc>${ORIGIN}${prefix}/w/${id}</loc><lastmod>2026-11-27T00:00:00.000Z</lastmod>${links}</url>`
			);
		}
		for (const w of words.filter((x) => x.status === 'rejected')) {
			expect(seen.some((l) => l.endsWith(`/w/${w.id}`))).toBe(false);
		}
	});

	it('has no page without a live entry, or that is not a number', async () => {
		const empty = [1, 2, 3, 4, 5, 6, 30].find((p) => !pages.includes(p));
		for (const page of [String(empty), '99', '0', '-1', 'abc', '1.5', '1e3', '', '9999999']) {
			await expect(get(`/sitemap.xml?page=${page}`), page).rejects.toMatchObject({ status: 404 });
		}
	});
});

describe('GET /robots.txt', () => {
	it('keeps crawlers off the API, admin and files only, and names the sitemap', async () => {
		const response = await robotsGET(event('/robots.txt'));
		const body = await response.text();
		expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
		expect(body.startsWith('User-agent: *\n')).toBe(true);
		for (const p of ['/api/', '/admin', '/en/admin', '/mn/admin', '/data/', '/dl/']) {
			expect(body).toContain(`Disallow: ${p}\n`);
		}
		// Pages that say `noindex` must be fetched for it to be read.
		for (const p of [
			'/search',
			'/en/search',
			'/account',
			'/signin',
			'/review',
			'/mn/w/*/suggest'
		]) {
			expect(body).not.toContain(`Disallow: ${p}\n`);
		}
		expect(body).not.toMatch(/Disallow: \/(w|s|mn|en)?\n/);
		expect(body).toContain(`\nSitemap: ${ORIGIN}/sitemap.xml\n`);
	});
});
