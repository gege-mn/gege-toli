import { createHash } from 'node:crypto';
import { formatChange, SET_SIZE } from '../../definitions.ts';
import { definitionDataProblems, mismatch } from '../../events/changes.ts';
import { eventFile, formatEvent } from '../../events/event.ts';
import { GENESIS, hashInput } from '../../events/hash.ts';
import { shardOf } from '../../words.ts';
import { renderContributors } from './contributors.ts';
import { publicEvent } from './events.ts';
import { EXPORT_PATH, renderHead, type ChangesSum, type Head } from './head.ts';
import { CHANGES_NAME, EXPORT_PREFIX, HEAD_KEY } from './keys.ts';
import { deleteAll, listAll, R2FileWriter, readText, type Written } from './r2.ts';
import {
	changesTo,
	countChanges,
	eventsTo,
	exportHead,
	Moved,
	readUsers,
	wordsAsOf,
	type ExportHead
} from './read.ts';
import { wordLine } from './shards.ts';
import { fileSum, type FileSum } from './sums.ts';

const JSONL = 'application/jsonl; charset=utf-8';
const JSON_TYPE = 'application/json; charset=utf-8';

export interface ExportEnv {
	DB: D1Database;
	FILES: R2Bucket;
}

export interface ExportOptions {
	/** When the export is written, for `exported`. */
	now?: () => Date;
	pageSize?: number;
	partBytes?: number;
	/** Tries when an entry moves during the read (`Moved`). */
	attempts?: number;
}

export interface ExportResult {
	/** Nothing had changed since the export already in R2, which was left as it is. */
	skipped: boolean;
	event: number;
	hash: string;
	words: number;
	contributors: number;
	events: number;
	/** Versions of definitions made on the site. */
	definitions: number;
	/** The files of `data/`, and their size together. */
	files: number;
	bytes: number;
	/** Keys under `export/` that the new export no longer has, deleted after its head. */
	removed: string[];
}

/** What starts with no letter: signs, and the letters of other scripts in the block. */
const OTHER = 'words/other.jsonl';

const lineCount = (text: string) => text.split('\n').length - 1;

/**
 * The export in R2 when it already holds this head and these contributors (a change of name or
 * display is not an event), with every file it lists present at its size.
 */
async function current(
	bucket: R2Bucket,
	head: ExportHead,
	contributors: FileSum,
	changes: number
): Promise<Head | null> {
	const text = await readText(bucket, HEAD_KEY);
	if (text === null) return null;
	let previous: Head;
	try {
		previous = JSON.parse(text) as Head;
	} catch {
		return null;
	}
	if (previous?.event !== head.id || previous.hash !== head.hash) return null;
	if (!Array.isArray(previous.files)) return null;
	const listed = previous.files.find((f) => f.name === 'contributors.jsonl');
	if (listed?.sha256 !== contributors.sha256) return null;
	// A release from before definitions could be changed leaves them out, at the same event.
	if ((previous.definitions?.lines ?? 0) !== changes) return null;
	const present = await listAll(bucket, EXPORT_PREFIX);
	for (const f of [...previous.files, ...(previous.definitions ? [previous.definitions] : [])]) {
		if (present.get(EXPORT_PREFIX + f.name)?.size !== f.bytes) return null;
	}
	return previous;
}

/**
 * The nightly export: every file of `data/` as of the last event, and the changes to the
 * definitions, written to `export/` in R2 from paged reads of D1, the head last, so that a reader
 * who finds a head finds every file it names.
 */
export async function runExport(env: ExportEnv, options: ExportOptions = {}) {
	const attempts = options.attempts ?? 3;
	for (let attempt = 1; ; attempt++) {
		try {
			return await exportOnce(env, options);
		} catch (e) {
			if (!(e instanceof Moved) || attempt >= attempts) throw e;
		}
	}
}

async function exportOnce(env: ExportEnv, options: ExportOptions): Promise<ExportResult> {
	const { DB: db, FILES: bucket } = env;
	const head = await exportHead(db);
	const contributors = renderContributors(await readUsers(db, options.pageSize));
	const contributorsSum = await fileSum('contributors.jsonl', contributors);

	// A database not yet seeded has nothing to say; publishing that would empty the repository.
	if (head.id === 0) {
		const none = { event: 0, hash: head.hash, words: 0, contributors: 0, events: 0, files: 0 };
		return { skipped: true, ...none, definitions: 0, bytes: 0, removed: [] };
	}
	const changes = await countChanges(db, head);
	const previous = await current(bucket, head, contributorsSum, changes);
	if (previous) {
		return {
			skipped: true,
			event: previous.event,
			hash: previous.hash,
			words: previous.words,
			contributors: previous.contributors,
			events: previous.events,
			definitions: previous.definitions?.lines ?? 0,
			files: previous.files.length,
			bytes: previous.files.reduce((n, f) => n + f.bytes, 0),
			removed: []
		};
	}

	const opened: R2FileWriter[] = [];
	const open = (name: string) => {
		const writer = new R2FileWriter(bucket, EXPORT_PREFIX + name, {
			contentType: JSONL,
			partBytes: options.partBytes
		});
		opened.push(writer);
		return writer;
	};
	const written = new Map<string, Written>();

	try {
		// First, so that one that does not match its event stops the export before any file is up.
		const definitions = await writeChanges(db, head, changes, options.pageSize, open);
		const words = await writeWords(db, head, options.pageSize, open, written);
		const events = await writeEvents(db, head, options.pageSize, open, written);
		const people = open('contributors.jsonl');
		await people.write(contributors);
		written.set('contributors.jsonl', await people.close());

		const files = [...written]
			.map(([name, w]) => ({ name, bytes: w.bytes, sha256: w.sha256 }))
			.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
		for (const f of files)
			if (!EXPORT_PATH.test(f.name)) throw new Error(`not an export path: ${f.name}`);
		const text = renderHead({
			event: head.id,
			hash: head.hash,
			at: head.at,
			exported: (options.now?.() ?? new Date()).toISOString(),
			words,
			contributors: lineCount(contributors),
			events,
			files,
			definitions
		});
		await bucket.put(HEAD_KEY, text, {
			httpMetadata: { contentType: JSON_TYPE },
			sha256: (await fileSum('head.json', text)).sha256
		});

		const keep = new Set([HEAD_KEY, ...files.map((f) => EXPORT_PREFIX + f.name)]);
		if (definitions) keep.add(EXPORT_PREFIX + definitions.name);
		const removed = [...(await listAll(bucket, EXPORT_PREFIX)).keys()].filter((k) => !keep.has(k));
		await deleteAll(bucket, removed);

		return {
			skipped: false,
			event: head.id,
			hash: head.hash,
			words,
			contributors: lineCount(contributors),
			events,
			definitions: definitions?.lines ?? 0,
			files: files.length,
			bytes: files.reduce((n, f) => n + f.bytes, 0),
			removed
		};
	} catch (e) {
		await Promise.all(opened.map((w) => w.abort()));
		throw e;
	}
}

/**
 * The changes to the definitions up to the head, each held to the hash in its event. An event is
 * of one version at most, so where there are as many as events, none is missing.
 */
async function writeChanges(
	db: D1Database,
	head: ExportHead,
	events: number,
	pageSize: number | undefined,
	open: (name: string) => R2FileWriter
): Promise<ChangesSum | undefined> {
	let writer: R2FileWriter | undefined;
	let lines = 0;
	const versions = new Map<number, number>();
	for await (const page of changesTo(db, head, pageSize)) {
		writer ??= open(CHANGES_NAME);
		let text = '';
		for (const { event, made } of page) {
			const wrong = mismatch(event, made);
			if (wrong) throw new Error(`version ${made.version} of definition ${made.n}: ${wrong}`);
			// A database seeded again has the versions from before without their events.
			const before = versions.get(made.n) ?? (made.n <= SET_SIZE ? 1 : 0);
			if (made.version !== before + 1) {
				throw new Error(
					`version ${made.version} of definition ${made.n} does not follow version ${before}`
				);
			}
			versions.set(made.n, made.version);
			text += formatChange(event.id, made) + '\n';
		}
		await writer.write(text);
		lines += page.length;
	}
	if (lines !== events) {
		throw new Error(`the log changes definitions ${events} times, and ${lines} versions are kept`);
	}
	if (!writer) return undefined;
	const { bytes, sha256 } = await writer.close();
	return { name: CHANGES_NAME, lines, bytes, sha256 };
}

/**
 * Every entry, in the file of its first letter. Entries come in the order of the script, so a
 * letter's file is whole when the next begins and is closed then: left open, each would hold a
 * part of 8 MiB. What is no letter comes both before them and after, so OTHER waits for the end.
 */
async function writeWords(
	db: D1Database,
	head: ExportHead,
	pageSize: number | undefined,
	open: (name: string) => R2FileWriter,
	written: Map<string, Written>
): Promise<number> {
	const writers = new Map<string, R2FileWriter>();
	const close = async (name: string, writer: R2FileWriter) => {
		written.set(name, await writer.close());
		writers.delete(name);
	};
	let words = 0;

	for await (const page of wordsAsOf(db, head, pageSize)) {
		const lines = new Map<string, string[]>();
		for (const word of page) {
			const name = `words/${shardOf(word.bichig)}`;
			const list = lines.get(name) ?? [];
			if (list.length === 0) lines.set(name, list);
			list.push(wordLine(word));
			words++;
		}
		for (const [name, list] of lines) {
			let writer = writers.get(name);
			if (!writer) {
				if (written.has(name)) throw new Error(`${name} was closed before its last entry`);
				for (const [done, w] of writers) if (done !== OTHER) await close(done, w);
				writers.set(name, (writer = open(name)));
			}
			await writer.write(list.join(''));
		}
	}
	for (const [name, writer] of writers) await close(name, writer);
	return words;
}

/**
 * The log up to the head, one file after another, checking every link and hash as it goes, and
 * that no definition's text is in it: an export never publishes a chain that `check:data` would
 * refuse.
 */
async function writeEvents(
	db: D1Database,
	head: ExportHead,
	pageSize: number | undefined,
	open: (name: string) => R2FileWriter,
	written: Map<string, Written>
): Promise<number> {
	let writer: R2FileWriter | null = null;
	let file = '';
	let lines: string[] = [];
	let prev = { id: 0, hash: GENESIS };
	const flush = async () => {
		if (writer && lines.length > 0) await writer.write(lines.join(''));
		lines = [];
	};

	for await (const rows of eventsTo(db, head, pageSize)) {
		for (const row of rows) {
			if (row.id !== prev.id + 1 || row.prev_hash !== prev.hash) {
				throw new Error(`event ${row.id} does not follow event ${prev.id} in the chain`);
			}
			if (createHash('sha256').update(hashInput(row)).digest('hex') !== row.hash) {
				throw new Error(`event ${row.id}: its hash is not the hash of its fields`);
			}
			const name = `events/${eventFile(row.id)}`;
			if (name !== file) {
				await flush();
				if (writer) written.set(file, await writer.close());
				writer = open(name);
				file = name;
			}
			const event = publicEvent(row);
			const problems = definitionDataProblems(event.type, event.data);
			if (problems.length > 0) throw new Error(`event ${row.id}: ${problems.join('; ')}`);
			lines.push(formatEvent(event) + '\n');
			prev = { id: row.id, hash: row.hash };
		}
		await flush();
	}
	if (writer) written.set(file, await writer.close());
	if (prev.id !== head.id || prev.hash !== head.hash) {
		throw new Error(`the log ends at event ${prev.id}, before its head ${head.id}`);
	}
	return prev.id;
}
