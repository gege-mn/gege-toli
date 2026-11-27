import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { freshDb } from '../test/db';
import { recorded } from './fixture.test-helper';
import { GzipWriter } from './gzip';
import { deleteAll, listAll, R2FileWriter } from './r2';

let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ files, dispose } = await freshDb()));
afterAll(() => dispose());

const MiB = 1024 * 1024;
const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');
const bytesOf = async (key: string) =>
	new Uint8Array((await (await files.get(key))?.arrayBuffer()) ?? []);

/** Bytes that do not repeat at any part boundary, so a misplaced part shows. */
function noise(n: number) {
	const out = new Uint8Array(n);
	let x = 2463534242;
	for (let i = 0; i < n; i++) {
		x ^= x << 13;
		x ^= x >>> 17;
		x ^= x << 5;
		out[i] = x & 0xff;
	}
	return out;
}

describe('R2FileWriter', () => {
	it('puts a small file at once, with its size and SHA-256', async () => {
		const { bucket, log } = recorded(files);
		const w = new R2FileWriter(bucket, 't/small.txt', { contentType: 'text/plain' });
		await w.write('ᠠᠪ\n');
		await w.write(new Uint8Array());
		await w.write('b');
		const done = await w.close();
		expect(done).toEqual({ key: 't/small.txt', bytes: 8, sha256: sha('ᠠᠪ\nb') });
		expect(log).toEqual(['put t/small.txt']);
		const object = await files.get('t/small.txt');
		expect(await object?.text()).toBe('ᠠᠪ\nb');
		expect(object?.httpMetadata?.contentType).toBe('text/plain');
	});

	it('writes an empty file', async () => {
		const done = await new R2FileWriter(files, 't/empty', { contentType: 'text/plain' }).close();
		expect(done.bytes).toBe(0);
		expect((await files.head('t/empty'))?.size).toBe(0);
	});

	it(
		'sends a large file in parts of one size, which join to the same bytes',
		{ timeout: 30_000 },
		async () => {
			const data = noise(12 * MiB + 12345);
			const { bucket, log } = recorded(files);
			const w = new R2FileWriter(bucket, 't/large.bin', {
				contentType: 'application/octet-stream',
				partBytes: 5 * MiB
			});
			for (let i = 0; i < data.length; i += 777_777) await w.write(data.subarray(i, i + 777_777));
			expect(log).toEqual([]);
			const done = await w.close();
			expect(log).toEqual(['complete t/large.bin']);
			expect(done).toEqual({ key: 't/large.bin', bytes: data.length, sha256: sha(data) });
			const back = await bytesOf('t/large.bin');
			expect(back.length).toBe(data.length);
			expect(sha(back)).toBe(sha(data));
		}
	);

	it('ends on a whole part without an empty one', { timeout: 30_000 }, async () => {
		const data = noise(10 * MiB);
		const w = new R2FileWriter(files, 't/exact.bin', { contentType: 'x/y', partBytes: 5 * MiB });
		await w.write(data);
		await w.close();
		expect(sha(await bytesOf('t/exact.bin'))).toBe(sha(data));
	});

	it(
		'leaves nothing behind when aborted, even after parts went up',
		{ timeout: 30_000 },
		async () => {
			const w = new R2FileWriter(files, 't/aborted.bin', {
				contentType: 'x/y',
				partBytes: 5 * MiB
			});
			await w.write(noise(6 * MiB));
			await w.abort();
			expect(await files.head('t/aborted.bin')).toBeNull();
			await expect(w.write('x')).rejects.toThrow();
		}
	);

	it('refuses parts R2 would refuse', () => {
		expect(() => new R2FileWriter(files, 'x', { contentType: 'x', partBytes: MiB })).toThrow();
	});
});

describe('listAll and deleteAll', () => {
	it('list and delete everything under a prefix', async () => {
		for (const k of ['p/a', 'p/b', 'q/c']) await files.put(k, k);
		expect([...(await listAll(files, 'p/')).keys()]).toEqual(['p/a', 'p/b']);
		await deleteAll(files, ['p/a', 'p/b']);
		expect((await listAll(files, 'p/')).size).toBe(0);
		expect(await files.head('q/c')).not.toBeNull();
	});
});

describe('GzipWriter', () => {
	it('compresses what it is given into its sink, as gzip reads it', async () => {
		const chunks: Uint8Array[] = [];
		const gz = new GzipWriter((c) => Promise.resolve(void chunks.push(c)));
		const text = 'ᠠᠭᠤᠯᠠ\n'.repeat(50_000);
		await gz.write(text.slice(0, 1000));
		await gz.write(new TextEncoder().encode(text.slice(1000)));
		await gz.close();
		const packed = Buffer.concat(chunks);
		expect(gunzipSync(packed).toString('utf8')).toBe(text);
	});

	it('fails, and does not hang, when its sink fails', async () => {
		const gz = new GzipWriter(() => Promise.reject(new Error('sink')));
		const big = noise(4 * MiB);
		await expect(
			(async () => {
				await gz.write(big);
				await gz.close();
			})()
		).rejects.toThrow('sink');
	});
});
