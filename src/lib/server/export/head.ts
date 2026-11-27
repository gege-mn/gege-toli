import { GENESIS, sha256Hex } from '../../events/hash.ts';
import { fileSum, toBytes, type FileSum } from './sums.ts';

/** `data/head.json`: what an export holds, so a copy can be checked against it. */
export interface Head {
	/** The last event's id, 0 before the first. */
	event: number;
	/** The last event's hash, 64 zeros before the first. */
	hash: string;
	/** The last event's time; null before the first. */
	at: string | null;
	/** When the export was written. */
	exported: string;
	words: number;
	contributors: number;
	events: number;
	/** Every file of the export but head.json, by its path under `data/`, sorted. */
	files: FileSum[];
}

export interface HeadInput {
	last: { id: number; hash: string; at: string } | null;
	exported: string;
	words: number;
	contributors: number;
	events: number;
	/** Path under `data/` (`words/a.jsonl`, `contributors.jsonl`, `events/2026-11.jsonl`) → contents. */
	files: ReadonlyMap<string, string | Uint8Array>;
}

export const EXPORT_PATH =
	/^(?:words\/[a-z]+\.jsonl|contributors\.jsonl|events\/\d{4}-\d{2}\.jsonl)$/;

export async function buildHead(input: HeadInput): Promise<Head> {
	const names = [...input.files.keys()].sort();
	for (const name of names) {
		if (!EXPORT_PATH.test(name)) throw new Error(`not an export path: ${name}`);
	}
	return {
		event: input.last?.id ?? 0,
		hash: input.last?.hash ?? GENESIS,
		at: input.last?.at ?? null,
		exported: input.exported,
		words: input.words,
		contributors: input.contributors,
		events: input.events,
		files: await Promise.all(names.map((name) => fileSum(name, input.files.get(name) ?? '')))
	};
}

export const renderHead = (head: Head) =>
	JSON.stringify(
		{
			event: head.event,
			hash: head.hash,
			at: head.at,
			exported: head.exported,
			words: head.words,
			contributors: head.contributors,
			events: head.events,
			files: head.files.map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 }))
		},
		null,
		'\t'
	) + '\n';

/** Problems with `data/head.json` against the files beside it and the event log's end. */
export async function checkHead(
	text: string,
	files: ReadonlyMap<string, string | Uint8Array>,
	counts: { words: number; contributors: number; events: number },
	last: { id: number; hash: string } | null
): Promise<string[]> {
	let head: Head;
	try {
		head = JSON.parse(text) as Head;
	} catch {
		return ['head.json: not JSON'];
	}
	const out: string[] = [];
	if (!Array.isArray(head?.files)) return ['head.json: no files list'];
	if (renderHead(head) !== text) out.push('head.json: not in canonical form');
	if (head.event !== (last?.id ?? 0) || head.hash !== (last?.hash ?? GENESIS)) {
		out.push(`head.json: names event ${head.event}, but the log ends at ${last?.id ?? 0}`);
	}
	for (const key of ['words', 'contributors', 'events'] as const) {
		if (head[key] !== counts[key])
			out.push(`head.json: ${key} is ${head[key]}, not ${counts[key]}`);
	}
	const listed = new Set(head.files.map((f) => f.name));
	for (const name of files.keys()) {
		if (!listed.has(name)) out.push(`head.json: does not list ${name}`);
	}
	await Promise.all(
		head.files.map(async (f) => {
			const data = files.get(f.name);
			if (data === undefined) return out.push(`head.json: lists ${f.name}, which is missing`);
			const bytes = toBytes(data);
			if (bytes.byteLength !== f.bytes || (await sha256Hex(bytes)) !== f.sha256) {
				out.push(`head.json: ${f.name} does not match its size and SHA-256`);
			}
		})
	);
	return out;
}
