import { sha256Hex } from '../../events/hash.ts';

export interface FileSum {
	name: string;
	bytes: number;
	sha256: string;
}

export const toBytes = (data: string | Uint8Array) =>
	typeof data === 'string' ? new TextEncoder().encode(data) : data;

export async function fileSum(name: string, data: string | Uint8Array): Promise<FileSum> {
	const bytes = toBytes(data);
	return { name, bytes: bytes.byteLength, sha256: await sha256Hex(bytes) };
}

/** A `SHA256SUMS` file, as `sha256sum -c` reads it: `<hex>  <name>` per line, sorted by name. */
export const renderSums = (sums: Iterable<FileSum>) =>
	[...sums]
		.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
		.map((s) => {
			if (/[\n\\]/.test(s.name)) throw new Error(`cannot list ${JSON.stringify(s.name)}`);
			return `${s.sha256}  ${s.name}\n`;
		})
		.join('');
