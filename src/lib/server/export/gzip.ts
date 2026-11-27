import { toBytes } from './sums.ts';

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
	const out = new Response(
		new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream)
	);
	return new Uint8Array(await out.arrayBuffer());
}

export const gzip = (data: string | Uint8Array) =>
	pipe(toBytes(data), new CompressionStream('gzip'));

export const gunzip = (data: Uint8Array) => pipe(data, new DecompressionStream('gzip'));

const SLICE = 1024 * 1024;

/**
 * Gzips what is written to it into `sink` as it goes, so neither the text nor all of the
 * compressed file need be held at once.
 */
export class GzipWriter {
	readonly #writer: WritableStreamDefaultWriter<BufferSource>;
	readonly #drained: Promise<void>;

	constructor(sink: (chunk: Uint8Array) => Promise<void>) {
		const stream = new CompressionStream('gzip');
		this.#writer = stream.writable.getWriter();
		const reader = stream.readable.getReader();
		this.#drained = (async () => {
			try {
				for (;;) {
					const { done, value } = await reader.read();
					if (done) return;
					await sink(value);
				}
			} catch (e) {
				// Without this the writable side waits for a reader that has gone, and never settles.
				await reader.cancel(e).catch(() => undefined);
				throw e;
			}
		})();
		this.#drained.catch(() => undefined);
	}

	/** Large arrays go in slices, which the stream reads without a copy of the whole. */
	async write(data: string | Uint8Array) {
		const bytes = toBytes(data);
		for (let i = 0; i < bytes.byteLength; i += SLICE) {
			const slice = bytes.subarray(i, i + SLICE) as Uint8Array<ArrayBuffer>;
			await Promise.race([this.#writer.write(slice), this.#drained]);
		}
	}

	async close() {
		await Promise.race([this.#writer.close(), this.#drained]);
		await this.#drained;
	}

	async abort(reason?: unknown) {
		await this.#writer.abort(reason).catch(() => undefined);
		await this.#drained.catch(() => undefined);
	}
}
