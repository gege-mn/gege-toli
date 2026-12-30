import { GENESIS, sha256Hex } from '../../events/hash.ts';
import { CHANGES_NAME } from './keys.ts';
import { fileSum, toBytes, type FileSum } from './sums.ts';

export interface ChangesSum extends FileSum {
	lines: number;
}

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
	/** `definitions/changes.jsonl`, which is not of `data/`; absent while no definition has changed. */
	definitions?: ChangesSum;
}

export interface HeadInput {
	last: { id: number; hash: string; at: string } | null;
	exported: string;
	words: number;
	contributors: number;
	events: number;
	/** Path under `data/` (`words/a.jsonl`, `contributors.jsonl`, `events/0000001.jsonl`) → contents. */
	files: ReadonlyMap<string, string | Uint8Array>;
}

export const EXPORT_PATH = /^(?:words\/[a-z]+\.jsonl|contributors\.jsonl|events\/\d{7}\.jsonl)$/;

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
			files: head.files.map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 })),
			...(head.definitions && {
				definitions: {
					name: head.definitions.name,
					lines: head.definitions.lines,
					bytes: head.definitions.bytes,
					sha256: head.definitions.sha256
				}
			})
		},
		null,
		'\t'
	) + '\n';

async function changesProblems(named: ChangesSum | null | undefined, text: string | null) {
	if (named === undefined) return text === null ? [] : [`head.json: does not name ${CHANGES_NAME}`];
	if (named?.name !== CHANGES_NAME) return ['head.json: definitions is not of its file'];
	if (text === null) return [`head.json: names ${CHANGES_NAME}, which is missing`];
	const { bytes, sha256 } = await fileSum(CHANGES_NAME, text);
	const same = named.bytes === bytes && named.sha256 === sha256;
	return same && named.lines === text.split('\n').length - 1
		? []
		: [`head.json: ${CHANGES_NAME} does not match its lines, size and SHA-256`];
}

/**
 * Problems with `data/head.json` against the files beside it, the event log's end, and
 * `definitions/changes.jsonl`, null when there is none.
 */
export async function checkHead(
	text: string,
	files: ReadonlyMap<string, string | Uint8Array>,
	counts: { words: number; contributors: number; events: number },
	last: { id: number; hash: string } | null,
	changes: string | null = null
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
	out.push(...(await changesProblems(head.definitions, changes)));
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
