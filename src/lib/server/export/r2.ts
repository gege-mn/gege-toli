import { createHash } from 'node:crypto';

/** R2 takes the parts of a multipart upload at one size, 5 MiB or more, but for the last. */
export const PART_BYTES = 8 * 1024 * 1024;
const MIN_PART_BYTES = 5 * 1024 * 1024;

const encoder = new TextEncoder();

export interface Written {
	key: string;
	bytes: number;
	sha256: string;
}

/**
 * Writes one R2 object a piece at a time, hashing what it writes. It holds at most one part in
 * memory: a file that outgrows a part goes up as a multipart upload, which R2 shows to readers
 * only once it is complete, as it does a plain put.
 */
export class R2FileWriter {
	readonly key: string;
	readonly #bucket: R2Bucket;
	readonly #options: R2PutOptions & R2MultipartOptions;
	readonly #partBytes: number;
	readonly #hash = createHash('sha256');
	#chunks: Uint8Array[] = [];
	#buffered = 0;
	#bytes = 0;
	#upload: R2MultipartUpload | null = null;
	#parts: R2UploadedPart[] = [];
	#closed = false;

	constructor(bucket: R2Bucket, key: string, options: { contentType: string; partBytes?: number }) {
		this.key = key;
		this.#bucket = bucket;
		this.#options = { httpMetadata: { contentType: options.contentType } };
		this.#partBytes = options.partBytes ?? PART_BYTES;
		if (this.#partBytes < MIN_PART_BYTES) throw new Error('an R2 part is 5 MiB or more');
	}

	get bytes() {
		return this.#bytes;
	}

	async write(data: string | Uint8Array) {
		if (this.#closed) throw new Error(`${this.key}: written after it was closed`);
		const bytes = typeof data === 'string' ? encoder.encode(data) : data;
		if (bytes.byteLength === 0) return;
		this.#hash.update(bytes);
		this.#chunks.push(bytes);
		this.#buffered += bytes.byteLength;
		this.#bytes += bytes.byteLength;
		while (this.#buffered >= this.#partBytes) await this.#send(this.#take(this.#partBytes));
	}

	#take(n: number): Uint8Array {
		if (this.#chunks.length === 1 && this.#chunks[0].byteLength === n) {
			this.#buffered = 0;
			return this.#chunks.pop() as Uint8Array;
		}
		const out = new Uint8Array(n);
		let offset = 0;
		while (offset < n) {
			const chunk = this.#chunks[0];
			const k = Math.min(chunk.byteLength, n - offset);
			out.set(chunk.subarray(0, k), offset);
			offset += k;
			if (k === chunk.byteLength) this.#chunks.shift();
			else this.#chunks[0] = chunk.subarray(k);
		}
		this.#buffered -= n;
		return out;
	}

	async #send(part: Uint8Array) {
		this.#upload ??= await this.#bucket.createMultipartUpload(this.key, this.#options);
		this.#parts.push(await this.#upload.uploadPart(this.#parts.length + 1, part));
	}

	async close(): Promise<Written> {
		if (this.#closed) throw new Error(`${this.key}: closed twice`);
		this.#closed = true;
		const rest = this.#take(this.#buffered);
		const sha256 = this.#hash.digest('hex');
		if (this.#upload) {
			if (rest.byteLength > 0) await this.#send(rest);
			await this.#upload.complete(this.#parts);
			this.#upload = null;
		} else {
			// R2 checks a plain put against this hash; a multipart upload has none to check.
			await this.#bucket.put(this.key, rest, { ...this.#options, sha256 });
		}
		return { key: this.key, bytes: this.#bytes, sha256 };
	}

	/** Drops what was written; nothing of it becomes visible. */
	async abort() {
		this.#closed = true;
		this.#chunks = [];
		this.#buffered = 0;
		const upload = this.#upload;
		this.#upload = null;
		if (upload) await upload.abort().catch(() => undefined);
	}
}

/** Every object under `prefix`, by key. */
export async function listAll(bucket: R2Bucket, prefix: string): Promise<Map<string, R2Object>> {
	const out = new Map<string, R2Object>();
	let cursor: string | undefined;
	for (;;) {
		const page = await bucket.list({ prefix, cursor, limit: 1000 });
		for (const object of page.objects) out.set(object.key, object);
		if (!page.truncated) return out;
		cursor = page.cursor;
	}
}

export async function readText(bucket: R2Bucket, key: string): Promise<string | null> {
	const object = await bucket.get(key);
	return object ? object.text() : null;
}

/** Deletes keys, a thousand at a time, as R2 allows. */
export async function deleteAll(bucket: R2Bucket, keys: readonly string[]) {
	for (let i = 0; i < keys.length; i += 1000) await bucket.delete(keys.slice(i, i + 1000));
}
