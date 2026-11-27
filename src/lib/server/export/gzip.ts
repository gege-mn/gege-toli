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
