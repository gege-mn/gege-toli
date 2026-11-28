import { describe, expect, it } from 'vitest';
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
	event: 1234,
	hash: sum('e'),
	at: '2026-11-27T22:00:00.000Z',
	exported: '2026-11-28T03:00:00.000Z',
	words: 53_599,
	contributors: 12,
	events: 1234,
	files: [
		{ name: 'contributors.jsonl', bytes: 2_000, sha256: sum('1') },
		{ name: 'events/2026-10.jsonl', bytes: 50_000, sha256: sum('2') },
		{ name: 'events/2026-11.jsonl', bytes: 60_000, sha256: sum('3') },
		{ name: 'words/a.jsonl', bytes: 400_000, sha256: sum('4') }
	]
});

const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;

async function open(locale: (typeof LOCALES)[number], objects: Record<string, string> = {}) {
	const { event, headers } = pageEvent('/download', { locale, files: fakeFiles(objects) });
	const data = await load(event);
	return { data, headers, ...renderIn(locale, Download, props(data), { path: '/download' }) };
}

const full = { 'snapshots/manifest.json': MANIFEST, 'export/head.json': HEAD };

describe('/download', () => {
	it('lists the snapshots from the manifest, newest first, each file with its size and sum', async () => {
		const { data, body, headers } = await open('en', full);
		expect(data.snapshots.map((s) => s.month)).toEqual(['2026-11', '2026-10']);
		// Sorted by format, whatever order the manifest gives.
		expect(data.snapshots[0].files.map((f) => f.label)).toEqual(['JSONL', 'CSV', 'SQLite']);
		expect(data.snapshots[0].files[1].href).toBe('/dl/2026-11/gege-toli-2026-11-01.csv.gz');
		expect(data.snapshots[0].sums).toBe('/dl/2026-11/SHA256SUMS');
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);

		expect(body).toContain('Taken on 1 November 2026');
		expect(body).toContain('href="/dl/2026-11/gege-toli-2026-11-01.sqlite.gz"');
		expect(body).toContain('9.8 MB');
		expect(body).toContain(sum('c'));
		expect(body).toContain('href="/dl/2026-11/SHA256SUMS"');
		expect(body).toContain('sha256sum -c SHA256SUMS');
		expect(body).toContain('shasum -a 256 -c SHA256SUMS');
		expect(body).toContain('Get-FileHash .\\gege-toli-2026-11-01.csv.gz -Algorithm SHA256');
	});

	it('links last night’s export, and the mirror, the licence and the fields', async () => {
		const { body, head } = await open('en', full);
		expect(body).toContain('href="/data/head.json"');
		expect(body).toContain('href="/data/words/a.jsonl"');
		expect(body).toContain('href="/data/contributors.jsonl"');
		expect(body.indexOf('events/2026-11.jsonl')).toBeLessThan(body.indexOf('events/2026-10.jsonl'));
		expect(body).toContain('53,599');
		expect(body).toContain('git clone https://github.com/gege-mn/gege-toli.git');
		expect(body).toContain(
			'href="https://github.com/gege-mn/gege-toli/archive/refs/heads/main.zip"'
		);
		expect(body).toContain(
			'Gege Toli contributors, CC BY 4.0, https://github.com/gege-mn/gege-toli'
		);
		expect(body).toContain('rel="license"');
		expect(body).toContain('href="https://github.com/gege-mn/gege-toli#the-data"');
		expect(body).toMatch(/<h1[^>]*>/);
		expect(head).toContain('"@type":"Dataset"');
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/en/download"/>');
	});

	it('says when the first snapshot comes while there is none, in every language', async () => {
		const next = nextSnapshotDay(new Date());
		for (const locale of LOCALES) {
			const { data, body, head } = await open(locale);
			expect(data.snapshots).toEqual([]);
			expect(data.today).toBeNull();
			expect(body).toContain('class="empty');
			expect(body + head).not.toMatch(RAW_INVISIBLE);
		}
		const en = (await open('en')).body;
		expect(en).toContain('No snapshot yet');
		expect(en).toContain(formatDate(next, 'en'));
		expect(en).not.toContain('/dl/');
		expect((await open('mn-MN')).body).toContain(formatDate(next, 'mn-MN'));
	});

	it('takes an unreadable manifest for none', async () => {
		const { data } = await open('en', { 'snapshots/manifest.json': '{"snapshots":[{}]}' });
		expect(data.snapshots).toEqual([]);
	});

	it('stands its words in bichig on the canvas, with the Latin across in panels', async () => {
		const { body, head } = await open('mn-Mong', full);
		expect(body).toContain('class="download v');
		expect(body).toContain(scriptHtml(m.info_dlTitle({}, { locale: 'mn-Mong' })));
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Татаж авах</span>');
		expect(body).toContain('class="panel');
		expect(body).toContain('lang="en"');
		expect(body).toContain('href="/dl/2026-11/gege-toli-2026-11-01.csv.gz"');
		expect(body).toContain('53,599');
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body + head).not.toMatch(RAW_INVISIBLE);
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/download"/>');
	});
});
