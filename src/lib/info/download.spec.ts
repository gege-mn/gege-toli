import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { freshDb } from '#lib/server/test/db.ts';
import { seedPeople } from '#lib/server/test/people.ts';
import { nextSnapshotDay } from '#lib/server/downloads.ts';
import { renderIn } from '#lib/testing/render.ts';
import { scriptHtml } from '#lib/ui/html.ts';
import { formatDate } from '#lib/ui/format.ts';
import { m } from '#lib/paraglide/messages.js';
import { load } from '../../routes/download/+page.server.ts';
import Download from '../../routes/download/+page.svelte';
import { fakeFiles, pageEvent, props } from '#lib/server/test/page.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';

const sum = (c: string) => c.repeat(64);

const MANIFEST = JSON.stringify({
	snapshots: [
		{
			month: '2026-11',
			date: '2026-11-01',
			files: [
				{ name: 'gege-toli-2026-11-01.sqlite.gz', bytes: 9_800_000, sha256: sum('c') },
				{ name: 'gege-toli-2026-11-01.csv.gz', bytes: 2_400_000, sha256: sum('b') },
				{ name: 'gege-toli-2026-11-01.jsonl.gz', bytes: 3_100_000, sha256: sum('a') }
			]
		},
		{
			month: '2026-10',
			date: '2026-10-01',
			files: [{ name: 'gege-toli-2026-10-01.csv.gz', bytes: 2_300_000, sha256: sum('d') }]
		}
	]
});

const HEAD = JSON.stringify({
	event: 51_234,
	hash: sum('e'),
	at: '2026-11-27T22:00:00.000Z',
	exported: '2026-11-28T03:00:00.000Z',
	words: 53_599,
	contributors: 12,
	events: 51_234,
	files: [
		{ name: 'contributors.jsonl', bytes: 2_000, sha256: sum('1') },
		{ name: 'events/0000001.jsonl', bytes: 50_000, sha256: sum('2') },
		{ name: 'events/0050001.jsonl', bytes: 60_000, sha256: sum('3') },
		{ name: 'words/a.jsonl', bytes: 400_000, sha256: sum('4') }
	]
});

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedPeople(db);
});
afterAll(() => dispose());

async function open(locale: (typeof LOCALES)[number], objects: Record<string, string> = {}) {
	const { event, headers } = pageEvent('/download', { db, locale, files: fakeFiles(objects) });
	const data = await load(event);
	return { data, headers, ...renderIn(locale, Download, props(data), { path: '/download' }) };
}

const full = { 'snapshots/manifest.json': MANIFEST, 'export/head.json': HEAD };

describe('/download', () => {
	it('offers the newest snapshot first, a button per format with its size', async () => {
		const { data, body, headers } = await open('en', full);
		expect(data.snapshots.map((s) => s.month)).toEqual(['2026-11', '2026-10']);
		// Sorted by format, whatever order the manifest gives.
		expect(data.snapshots[0].files.map((f) => f.label)).toEqual(['JSONL', 'CSV', 'SQLite']);
		expect(data.snapshots[0].files[1].href).toBe('/dl/2026-11/gege-toli-2026-11-01.csv.gz');
		expect(data.snapshots[0].sums).toBe('/dl/2026-11/SHA256SUMS');
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);

		expect(body).toContain('Taken on Nov 1, 2026');
		expect(body).toContain('href="/dl/2026-11/gege-toli-2026-11-01.sqlite.gz"');
		expect(body).toContain('SQLite · 9.8 MB');
		expect(body).not.toContain('archive/refs/heads/main.zip');
	});

	it('keeps sums, commands and last night’s export in the developers’ section', async () => {
		const { body, head } = await open('en', full);
		const dev = body.slice(body.indexOf('class="dev'));
		expect(dev).toContain(sum('c'));
		expect(dev).toContain('href="/dl/2026-11/SHA256SUMS"');
		expect(dev).toContain('href="/dl/2026-10/gege-toli-2026-10-01.csv.gz"');
		expect(dev).toContain('sha256sum -c SHA256SUMS');
		expect(dev).toContain('Get-FileHash .\\gege-toli-2026-11-01.csv.gz -Algorithm SHA256');
		expect(dev).toContain('href="/data/head.json"');
		expect(dev).toContain('href="/data/words/a.jsonl"');
		expect(dev).toContain('href="/data/contributors.jsonl"');
		expect(dev.indexOf('events/0050001.jsonl')).toBeGreaterThan(-1);
		expect(dev.indexOf('events/0050001.jsonl')).toBeLessThan(dev.indexOf('events/0000001.jsonl'));
		expect(dev).toContain('git clone https://github.com/gege-mn/gege-toli.git');
		expect(dev).toContain('href="https://github.com/gege-mn/gege-toli#the-data"');
		expect(body.indexOf('class="dev')).toBeGreaterThan(body.indexOf('class="credit'));
		expect(head).toContain('"@type":"Dataset"');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/download"/>');
	});

	it('gives the live count, the formats in plain words and the credit line to copy', async () => {
		const { body } = await open('en', full);
		expect(body).toMatch(/>5 words: bichig/);
		expect(body).toContain('Spreadsheet');
		expect(body).toContain('Database');
		expect(body).toContain('One word per line');
		expect(body).toContain(
			'Gege Toli contributors, CC BY 4.0, https://github.com/gege-mn/gege-toli'
		);
		expect(body).toMatch(/<h1[^>]*>/);
	});

	it('gives the next snapshot by the day in Ulaanbaatar', () => {
		// Midnight there is 16:00 in UTC.
		for (const [now, next] of [
			['2026-11-30T15:59:59.999Z', '2026-12-01'],
			['2026-11-30T16:00:00.000Z', '2026-12-01'],
			['2026-12-01T15:59:59.999Z', '2026-12-01'],
			['2026-12-01T16:00:00.000Z', '2027-01-01'],
			['2026-12-31T16:00:00.000Z', '2027-01-01']
		])
			expect(nextSnapshotDay(new Date(now)), now).toBe(next);
	});

	it('offers the repository on GitHub until the first snapshot, in every language', async () => {
		const next = nextSnapshotDay(new Date());
		for (const locale of LOCALES) {
			const { data, body, head } = await open(locale);
			expect(data.snapshots).toEqual([]);
			expect(data.today).toBeNull();
			expect(body).toContain(
				'href="https://github.com/gege-mn/gege-toli/archive/refs/heads/main.zip"'
			);
			expect(body).toContain('href="https://github.com/gege-mn/gege-toli/tree/main/data"');
			expect(body).not.toContain('/dl/');
			expect(body).not.toContain('class="empty');
			expect(body + head).not.toMatch(RAW_INVISIBLE);
		}
		const en = (await open('en')).body;
		expect(en).toContain('ZIP');
		expect(en).toContain(formatDate(next, 'en'));
		expect((await open('mn-MN')).body).toContain(formatDate(next, 'mn-MN'));
	});

	it('gives the credit line in the page’s language, in the script on the bichig site', async () => {
		const line = 'Гэгэ толийн оролцогчид, CC BY 4.0, https://github.com/gege-mn/gege-toli';
		const mn = (await open('mn-MN', full)).body;
		expect(mn).toContain(line);
		expect(mn).not.toContain('Gege Toli contributors');
		const bichig = (await open('mn-Mong', full)).body;
		expect(bichig).toMatch(new RegExp(`<p class="vh[^"]*" lang="mn-Cyrl">${line}</p>`));
		expect(bichig).toContain(scriptHtml(m.word_citeAuthors({}, { locale: 'mn-Mong' })));
		expect(bichig).not.toMatch(RAW_INVISIBLE);
	});

	it('says the daily and the monthly schedule in one sentence', async () => {
		const next = nextSnapshotDay(new Date());
		const { body } = await open('mn-MN');
		expect(body).toContain(
			`Өдөр бүр Улаанбаатарын цагаар 11:00-д шинэчилж, сар бүрийн хуулбарыг ${formatDate(next, 'mn-MN')} өдрөөс энд гаргана.`
		);
		expect(body).not.toContain('энд гарч эхлэх өдөр');
		expect(body.match(/11:00/g)).toHaveLength(2);
	});

	it('takes an unreadable manifest for none', async () => {
		const { data } = await open('en', { 'snapshots/manifest.json': '{"snapshots":[{}]}' });
		expect(data.snapshots).toEqual([]);
	});

	it('is bichig on the canvas, with no commands or sums for the ordinary reader', async () => {
		const { body, head } = await open('mn-Mong', full);
		expect(body).toContain('class="download v');
		expect(body).toContain(scriptHtml(m.info_dlTitle({}, { locale: 'mn-Mong' })));
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Татаж авах</span>');
		expect(body).toContain('href="/dl/2026-11/gege-toli-2026-11-01.csv.gz"');
		expect(body).not.toContain('sha256sum');
		expect(body).not.toContain('git clone');
		expect(body).not.toContain(sum('c'));
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body + head).not.toMatch(RAW_INVISIBLE);
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/download"/>');
	});
});
