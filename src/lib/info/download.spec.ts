import { describe, expect, it } from 'vitest';
import { nextSnapshotDay } from '#lib/server/downloads.ts';
import { fakeFiles, pageEvent, props } from '#lib/server/test/page.ts';
import { RAW_INVISIBLE, renderIn, skippedHeading } from '#lib/testing/render.ts';
import { formatDate } from '#lib/ui/format.ts';
import { FIELDS } from '#lib/words.ts';
import { load } from '../../routes/download/+page.server.ts';
import Download from '../../routes/download/+page.svelte';

const sum = (c: string) => c.repeat(64);

const MANIFEST = JSON.stringify({
	snapshots: [
		{
			month: '2026-11',
			date: '2026-11-01',
			files: [
				{ name: 'SHA256SUMS', bytes: 310, sha256: sum('9') },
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

const FULL = { 'snapshots/manifest.json': MANIFEST, 'export/head.json': HEAD };
const LOCALES = ['mn-Mong', 'mn-MN', 'en'] as const;

async function open(locale: (typeof LOCALES)[number], objects: Record<string, string> = {}) {
	const { event, headers } = pageEvent('/download', { locale, files: fakeFiles(objects) });
	const data = await load(event);
	return { data, headers, ...renderIn(locale, Download, props(data), { path: '/download' }) };
}

const links = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href);
const folds = (html: string) =>
	Object.fromEntries(
		[...html.matchAll(/<details[^]*?<h2[^>]*>([^<]*)<\/h2>([^]*?)<\/details>/g)].map(
			([, title, inside]) => [title, inside]
		)
	);

describe('/download', () => {
	it('offers the newest month in each format, what most can open first', async () => {
		const { data, body, headers } = await open('en', FULL);
		expect(data.snapshots.map((s) => s.month)).toEqual(['2026-11', '2026-10']);
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);

		const shown = body.slice(0, body.indexOf('<details'));
		expect(shown).toContain('Last updated Nov 1, 2026');
		expect(links(shown).filter((href) => href.startsWith('/dl/'))).toEqual([
			'/dl/2026-11/gege-toli-2026-11-01.csv.gz',
			'/dl/2026-11/gege-toli-2026-11-01.sqlite.gz',
			'/dl/2026-11/gege-toli-2026-11-01.jsonl.gz'
		]);
		for (const said of ['Spreadsheet', '2.4 MB', 'Database', '9.8 MB', 'One word per line'])
			expect(shown).toContain(said);
		expect(body).not.toContain('main.zip');
	});

	it('says where the changes to the meanings are, once there are any, and under which licences', async () => {
		const name = 'definitions/changes.jsonl';
		const definitions = { name, lines: 3, bytes: 4_200, sha256: sum('5') };
		const head = JSON.stringify({ ...JSON.parse(HEAD), definitions });
		for (const locale of LOCALES) {
			const { body } = await open(locale, { ...FULL, 'export/head.json': head });
			const shown = body.slice(0, body.indexOf('<details'));
			expect(links(shown), locale).toContain(`/data/${name}`);
			expect(shown, locale).toMatch(/4\.2 (KB|КБ)/);
			for (const licence of ['by-nc-sa/3.0', 'by/4.0'])
				expect(links(shown).join(' '), locale).toContain(licence);
			const before = (await open(locale, FULL)).body;
			expect(before, locale).not.toContain(name);
			expect(before, locale).toContain('definitions.jsonl');
		}
	});

	it('folds what few look for: the sums, the earlier months, the daily files, the fields', async () => {
		const { body } = await open('en', FULL);
		const { 'Checking a download': check, 'Earlier months': older, ...rest } = folds(body);
		const { 'Daily files': daily, Fields: fields } = rest;

		for (const c of ['a', 'b', 'c']) expect(check).toContain(sum(c));
		expect(links(check)).toEqual(['/dl/2026-11/SHA256SUMS']);
		expect(check).toContain('sha256sum -c SHA256SUMS');
		expect(check).toContain('Get-FileHash .\\gege-toli-2026-11-01.csv.gz -Algorithm SHA256');

		expect(links(older)).toEqual([
			'/dl/2026-10/gege-toli-2026-10-01.csv.gz',
			'/dl/2026-10/SHA256SUMS'
		]);

		expect(daily).toContain('id="today"');
		expect(links(daily)).toEqual([
			'/data/head.json',
			'/data/words/a.jsonl',
			'/en/log',
			'/data/events/0050001.jsonl',
			'/data/events/0000001.jsonl',
			'/data/contributors.jsonl'
		]);
		expect(daily).toContain('git clone https://github.com/gege-mn/gege-toli.git');

		const named = [...fields.matchAll(/<code[^>]*>([^<]*)<\/code>/g)].map(([, name]) => name);
		expect(named).toEqual([...FIELDS]);
		expect(links(fields)).toEqual(['https://github.com/gege-mn/gege-toli#the-data']);
	});

	it('gives the line that credits the data, and whose the counts are', async () => {
		const said = { en: 'Gege Toli contributors', mn: 'Гэгэ толийн оролцогчид' };
		for (const locale of LOCALES) {
			const { body } = await open(locale, FULL);
			const authors = said[locale === 'en' ? 'en' : 'mn'];
			expect(body, locale).toContain(
				`>${authors}, CC BY 4.0, https://github.com/gege-mn/gege-toli</p>`
			);
			expect(links(body)).toContain('https://www.1212.mn/');
		}
	});

	it('keeps the meanings apart: another file, another licence', async () => {
		for (const locale of LOCALES) {
			const { body, head } = await open(locale, FULL);
			expect(links(body)).toContain(
				'https://github.com/gege-mn/gege-toli/blob/main/definitions/definitions.jsonl'
			);
			expect(links(body)).toContain('https://toli.query.mn/');
			expect(links(body)).toContain('https://creativecommons.org/licenses/by-nc-sa/3.0/');
			const [, json] = head.match(/<script type="application\/ld\+json">([^]*?)<\/script>/) ?? [];
			const dataset = JSON.parse(json) as Record<string, unknown>;
			expect(dataset['@type']).toBe('Dataset');
			expect(dataset.license).toBe('https://creativecommons.org/licenses/by/4.0/');
			expect(dataset.distribution).toHaveLength(3);
		}
	});

	it('offers the repository on GitHub until the first month, and folds only what there is', async () => {
		const next = nextSnapshotDay(new Date());
		for (const locale of LOCALES) {
			const { data, body, head } = await open(locale);
			expect(data).toMatchObject({ snapshots: [], today: null, next });
			expect(links(body)).toContain(
				'https://github.com/gege-mn/gege-toli/archive/refs/heads/main.zip'
			);
			expect(links(body)).toContain('https://github.com/gege-mn/gege-toli/tree/main/data');
			expect(body).toContain(formatDate(next, locale));
			expect(body).not.toMatch(/\/dl\/|undefined/);
			expect(body.match(/<details/g)).toHaveLength(1);
			expect(head).not.toContain('distribution');
		}
	});

	it('takes an unreadable manifest for none', async () => {
		const { data } = await open('en', { 'snapshots/manifest.json': '{"snapshots":[{}]}' });
		expect(data.snapshots).toEqual([]);
	});

	it('has on the bichig site all it has across', async () => {
		const { body, head } = await open('mn-Mong', FULL);
		const across = links((await open('mn-MN', FULL)).body);
		expect(links(body)).toEqual(across.map((href) => href.replace('/mn/log', '/log')));
		expect(body).toContain('<span class="vh" lang="mn-Cyrl">Татаж авах</span></h1>');
		expect(skippedHeading(body)).toBeNull();
		expect(body).not.toMatch(/[\u1810-\u1819]/);
		expect(body + head).not.toMatch(RAW_INVISIBLE);
		expect(head).toContain('<link rel="canonical" href="https://toli.gege.mn/download"/>');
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
});
