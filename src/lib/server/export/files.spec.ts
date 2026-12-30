import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { GENESIS } from '../../events/hash';
import { gunzip, gzip } from './gzip';
import { buildHead, checkHead, renderHead } from './head';
import { addSnapshot, parseManifest, renderManifest, type Snapshot } from './manifest';
import { fileSum, renderSums } from './sums';

describe('gzip', () => {
	it('round-trips, and other tools read it', async () => {
		const text = 'ᠠᠭᠤᠯᠠ\n'.repeat(1000);
		const packed = await gzip(text);
		expect([...packed.slice(0, 2)]).toEqual([0x1f, 0x8b]);
		expect(packed.byteLength).toBeLessThan(text.length);
		expect(new TextDecoder().decode(await gunzip(packed))).toBe(text);
		expect(gunzipSync(packed).toString('utf8')).toBe(text);
		expect(await gunzip(await gzip(new Uint8Array()))).toEqual(new Uint8Array());
	});
});

describe('sums', () => {
	it('sizes and hashes the UTF-8 bytes', async () => {
		expect(await fileSum('a.txt', 'abc')).toEqual({
			name: 'a.txt',
			bytes: 3,
			sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
		});
		expect((await fileSum('b', 'ᠠ')).bytes).toBe(3);
	});

	it('writes SHA256SUMS as sha256sum -c reads it', async () => {
		const sums = await Promise.all([fileSum('z.csv.gz', 'z'), fileSum('a.jsonl.gz', 'a')]);
		expect(renderSums(sums)).toBe(`${sums[1].sha256}  a.jsonl.gz\n${sums[0].sha256}  z.csv.gz\n`);
		expect(() => renderSums([{ ...sums[0], name: 'a\nb' }])).toThrow();
	});
});

describe('manifest', () => {
	const snap = (month: string, day = '01'): Snapshot => ({
		month,
		date: `${month}-${day}`,
		files: [{ name: `gege-toli-${month}-${day}.csv.gz`, bytes: 10, sha256: 'a'.repeat(64) }]
	});

	it('keeps months newest first, one entry each', () => {
		let m = addSnapshot(null, snap('2026-12'));
		m = addSnapshot(m, snap('2027-02'));
		m = addSnapshot(m, snap('2027-01'));
		m = addSnapshot(m, snap('2027-01', '02'));
		expect(m.snapshots.map((s) => s.date)).toEqual(['2027-02-01', '2027-01-02', '2026-12-01']);
		const text = renderManifest(m);
		expect(text.endsWith('}\n')).toBe(true);
		expect(parseManifest(text)).toEqual(m);
	});

	it('refuses a malformed snapshot', () => {
		expect(() => addSnapshot(null, { ...snap('2026-12'), date: '2027-01-01' })).toThrow();
		expect(() => addSnapshot(null, { ...snap('2026-13') })).toThrow();
		expect(() => parseManifest('{"snapshots":[{"month":"2026-12"}]}')).toThrow();
		expect(() => parseManifest('[]')).toThrow();
	});
});

describe('head', () => {
	const files = new Map([
		['words/a.jsonl', '{"id":1}\n'],
		['contributors.jsonl', '{"id":1}\n'],
		['events/0000001.jsonl', '{}\n']
	]);
	const last = { id: 3, hash: 'b'.repeat(64), at: '2026-11-27T00:00:00.000Z' };
	const counts = { words: 1, contributors: 1, events: 3 };
	const make = () => buildHead({ last, exported: '2026-11-28T03:00:00.000Z', ...counts, files });

	it('lists every file, sorted, with its size and hash', async () => {
		const head = await make();
		expect(head.event).toBe(3);
		expect(head.files.map((f) => f.name)).toEqual([
			'contributors.jsonl',
			'events/0000001.jsonl',
			'words/a.jsonl'
		]);
		expect(head.files[0]).toEqual(await fileSum('contributors.jsonl', '{"id":1}\n'));
		expect(Object.keys(JSON.parse(renderHead(head)) as object)).toEqual([
			'event',
			'hash',
			'at',
			'exported',
			'words',
			'contributors',
			'events',
			'files'
		]);
	});

	it('starts at zero before the first event', async () => {
		const head = await buildHead({ ...counts, events: 0, last: null, exported: 'x', files });
		expect([head.event, head.hash, head.at]).toEqual([0, GENESIS, null]);
	});

	it('refuses a path outside the export', async () => {
		await expect(
			buildHead({ last, exported: 'x', ...counts, files: new Map([['../x', '']]) })
		).rejects.toThrow();
	});

	it('checks against the files and the log', async () => {
		const text = renderHead(await make());
		expect(await checkHead(text, files, counts, last)).toEqual([]);

		const changed = new Map(files).set('words/a.jsonl', '{"id":2}\n');
		changed.set('words/e.jsonl', '');
		expect(await checkHead(text, changed, counts, last)).toEqual([
			'head.json: does not list words/e.jsonl',
			'head.json: words/a.jsonl does not match its size and SHA-256'
		]);
		const fewer = new Map(files);
		fewer.delete('words/a.jsonl');
		expect(await checkHead(text, fewer, { ...counts, words: 2 }, { id: 4, hash: GENESIS })).toEqual(
			[
				'head.json: names event 3, but the log ends at 4',
				'head.json: words is 1, not 2',
				'head.json: lists words/a.jsonl, which is missing'
			]
		);
		expect(await checkHead(text.replaceAll('\t', '  '), files, counts, last)).toEqual([
			'head.json: not in canonical form'
		]);
	});

	it('names the changes to the definitions apart, once there are some', async () => {
		const changes = '{"event":3}\n';
		const plain = renderHead(await make());
		const sum = await fileSum('definitions/changes.jsonl', changes);
		const named = (over: object = {}) =>
			make().then((head) => renderHead({ ...head, definitions: { ...sum, lines: 1, ...over } }));
		const text = await named();
		expect(text.startsWith(plain.slice(0, -'\n}\n'.length) + ',\n\t"definitions": {')).toBe(true);

		const problems = (head: string, file: string | null) =>
			checkHead(head, files, counts, last, file);
		expect(await problems(text, changes)).toEqual([]);
		expect(await problems(plain, null)).toEqual([]);
		expect(await problems(plain, changes)).toEqual([
			'head.json: does not name definitions/changes.jsonl'
		]);
		expect(await problems(text, null)).toEqual([
			'head.json: names definitions/changes.jsonl, which is missing'
		]);
		for (const head of [text, await named({ lines: 2 })])
			expect(await problems(head, head === text ? changes + changes : changes)).toEqual([
				'head.json: definitions/changes.jsonl does not match its lines, size and SHA-256'
			]);
		expect(await problems(await named({ name: 'x' }), changes)).toEqual([
			'head.json: definitions is not of its file'
		]);
	});
});
