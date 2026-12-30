import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as data from '../../../routes/data/[...path]/+server';
import * as dl from '../../../routes/dl/[...path]/+server';
import { freshDb } from '../test/db';
import { matchesNone, parseRange } from './serve';

let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ files, dispose } = await freshDb());
	await files.put('export/head.json', '{"event":1}\n');
	await files.put('export/words/a.jsonl', '{"id":1}\n');
	await files.put('export/events/0000001.jsonl', '{"id":1}\n');
	await files.put('export/definitions/changes.jsonl', '{"n":1}\n');
	await files.put('export/definitions/definitions.jsonl', 'no');
	await files.put('export/secret.txt', 'no');
	await files.put('snapshots/manifest.json', '{"snapshots":[]}\n');
	await files.put('snapshots/2026-12/gege-toli-2026-12-01.csv.gz', '0123456789');
	await files.put('snapshots/2026-12/SHA256SUMS', 'abc  x\n');
	await files.put('snapshots/2026-12/other.txt', 'no');
});
afterAll(() => dispose());

type Handler = (event: never) => Response | Promise<Response>;
const call = (handler: Handler, path: string, init: RequestInit = {}) =>
	handler({
		params: { path },
		request: new Request(`https://toli.invalid/x/${path}`, init),
		platform: { env: { FILES: files } }
	} as never);
const getData = (path: string, init?: RequestInit) => call(data.GET, path, init);
const getDl = (path: string, init?: RequestInit) => call(dl.GET, path, init);

describe('/data', () => {
	it('serves the export with its type, ETag, caching and CORS', async () => {
		const res = await getData('words/a.jsonl');
		expect(res.status).toBe(200);
		expect(await res.text()).toBe('{"id":1}\n');
		expect(res.headers.get('content-type')).toBe('application/jsonl; charset=utf-8');
		expect(res.headers.get('content-length')).toBe('9');
		expect(res.headers.get('etag')).toMatch(/^"[0-9a-f]+"$/);
		expect(res.headers.get('cache-control')).toBe('public, max-age=300');
		expect(res.headers.get('access-control-allow-origin')).toBe('*');
		expect(res.headers.get('content-disposition')).toBeNull();

		const head = await getData('head.json');
		expect(head.headers.get('content-type')).toBe('application/json; charset=utf-8');
		expect(head.headers.get('cache-control')).toBe('public, max-age=60');
		expect((await getData('events/0000001.jsonl')).status).toBe(200);
		const changes = await getData('definitions/changes.jsonl');
		expect(changes.headers.get('content-type')).toBe('application/jsonl; charset=utf-8');
		expect(await changes.text()).toBe('{"n":1}\n');
	});

	it('answers a matching If-None-Match with 304 and no body', async () => {
		const etag = (await getData('words/a.jsonl')).headers.get('etag') ?? '';
		for (const header of [etag, `W/${etag}`, `"x", ${etag}`, '*']) {
			const res = await getData('words/a.jsonl', { headers: { 'if-none-match': header } });
			expect(res.status).toBe(304);
			expect(await res.text()).toBe('');
			expect(res.headers.get('etag')).toBe(etag);
		}
		const miss = await getData('words/a.jsonl', { headers: { 'if-none-match': '"other"' } });
		expect(miss.status).toBe(200);
	});

	it('answers HEAD without a body', async () => {
		const res = await call(data.HEAD, 'words/a.jsonl', { method: 'HEAD' });
		expect(res.status).toBe(200);
		expect(res.headers.get('content-length')).toBe('9');
		expect(res.body).toBeNull();
	});

	it('serves no path but the export, and no file that is not there', async () => {
		for (const path of [
			'secret.txt',
			'../snapshots/manifest.json',
			'words/../secret.txt',
			'words/../../export/head.json',
			'words/a.jsonl/',
			'/head.json',
			'words/A.jsonl',
			'words/a.json',
			'events/1.jsonl',
			'events/2026-11.jsonl',
			'events/0050001.jsonl',
			'words/%2e%2e/secret.txt',
			'words\\a.jsonl',
			'definitions/definitions.jsonl',
			'definitions/',
			'changes.jsonl',
			'',
			'words/b.jsonl'
		]) {
			const res = await getData(path);
			expect(res.status, path).toBe(404);
			expect(res.headers.get('cache-control')).toBe('no-store');
		}
	});

	it('answers a CORS preflight', async () => {
		const res = await (data.OPTIONS as Handler)({} as never);
		expect(res.status).toBe(204);
		expect(res.headers.get('access-control-allow-methods')).toContain('GET');
		expect(res.headers.get('access-control-allow-headers')).toContain('If-None-Match');
	});
});

describe('/dl', () => {
	it('serves the manifest inline and the files as downloads', async () => {
		const manifest = await getDl('manifest.json');
		expect(manifest.status).toBe(200);
		expect(manifest.headers.get('content-type')).toBe('application/json; charset=utf-8');
		expect(manifest.headers.get('content-disposition')).toBeNull();

		const file = await getDl('2026-12/gege-toli-2026-12-01.csv.gz');
		expect(file.status).toBe(200);
		expect(file.headers.get('content-type')).toBe('application/gzip');
		expect(file.headers.get('content-encoding')).toBeNull();
		expect(file.headers.get('content-disposition')).toBe(
			'attachment; filename="gege-toli-2026-12-01.csv.gz"'
		);
		expect(file.headers.get('accept-ranges')).toBe('bytes');
		expect(await file.text()).toBe('0123456789');

		const sums = await getDl('2026-12/SHA256SUMS');
		expect(sums.headers.get('content-type')).toBe('text/plain; charset=utf-8');
	});

	it('serves one byte range, and refuses one past the end', async () => {
		const path = '2026-12/gege-toli-2026-12-01.csv.gz';
		const part = await getDl(path, { headers: { range: 'bytes=2-4' } });
		expect(part.status).toBe(206);
		expect(part.headers.get('content-range')).toBe('bytes 2-4/10');
		expect(part.headers.get('content-length')).toBe('3');
		expect(await part.text()).toBe('234');

		const tail = await getDl(path, { headers: { range: 'bytes=-3' } });
		expect(await tail.text()).toBe('789');
		const open = await getDl(path, { headers: { range: 'bytes=8-' } });
		expect([open.status, await open.text()]).toEqual([206, '89']);

		const past = await getDl(path, { headers: { range: 'bytes=10-' } });
		expect(past.status).toBe(416);
		expect(past.headers.get('content-range')).toBe('bytes */10');

		const stale = await getDl(path, { headers: { range: 'bytes=2-4', 'if-range': '"stale"' } });
		expect([stale.status, await stale.text()]).toEqual([200, '0123456789']);
	});

	it('serves nothing outside the snapshots, nor a name that does not match its month', async () => {
		for (const path of [
			'2026-12/other.txt',
			'2026-12/gege-toli-2026-11-01.csv.gz',
			'2026-12/gege-toli-2026-12-01.txt.gz',
			'../export/head.json',
			'2026-12/../manifest.json',
			'2026-12/gege-toli-2026-12-02.csv.gz'
		]) {
			expect((await getDl(path)).status, path).toBe(404);
		}
	});
});

describe('headers', () => {
	it('match If-None-Match weakly, and read ranges as RFC 9110 does', () => {
		expect(matchesNone(null, '"a"')).toBe(false);
		expect(matchesNone('W/"a"', '"a"')).toBe(true);
		expect(matchesNone('"b" , "a"', '"a"')).toBe(true);
		expect(parseRange('bytes=0-0', 5)).toEqual({ offset: 0, length: 1 });
		expect(parseRange('bytes=3-99', 5)).toEqual({ offset: 3, length: 2 });
		expect(parseRange('bytes=-99', 5)).toEqual({ offset: 0, length: 5 });
		expect(parseRange('bytes=4-2', 5)).toBeNull();
		expect(parseRange('bytes=0-1,3-4', 5)).toBeNull();
		expect(parseRange('items=0-1', 5)).toBeNull();
		expect(parseRange('bytes=-0', 5)).toBe('unsatisfiable');
		expect(parseRange('bytes=0-', 0)).toBe('unsatisfiable');
	});
});
