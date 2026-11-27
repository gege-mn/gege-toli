import { contributorList } from './contributors.ts';
import { CSV_HEADER, csvLine } from './csv.ts';
import { publicEvent } from './events.ts';
import { GzipWriter } from './gzip.ts';
import { MANIFEST_KEY, SNAPSHOT_PREFIX } from './keys.ts';
import { addSnapshot, parseManifest, renderManifest, type Snapshot } from './manifest.ts';
import { deleteAll, listAll, R2FileWriter, readText, type Written } from './r2.ts';
import { eventsTo, exportHead, Moved, readUsers, wordsAsOf } from './read.ts';
import { wordLine } from './shards.ts';
import type { SqliteBuilder } from './sqlite.ts';
import { renderSums } from './sums.ts';

export const GZIP = 'application/gzip';
const TEXT = 'text/plain; charset=utf-8';
const JSON_TYPE = 'application/json; charset=utf-8';

export interface SnapshotEnv {
	DB: D1Database;
	FILES: R2Bucket;
}

export interface SnapshotOptions {
	/** sql.js's `dist/sql-wasm-browser.wasm`, compiled: a Worker gets it from a `.wasm` import. */
	wasm: WebAssembly.Module;
	/** The day the snapshot is of; its name and month come from this, in UTC. */
	now?: () => Date;
	pageSize?: number;
	partBytes?: number;
	attempts?: number;
	/** The SQLite file's budget, for tests; `SQLITE_BYTES` by default. */
	sqliteBytes?: number;
}

export interface SnapshotResult {
	/** This month already had a whole snapshot, which was left as it is. */
	skipped: boolean;
	snapshot: Snapshot;
	/** The last event in it; null when skipped. */
	event: number | null;
	/** Keys of the month's folder that the snapshot replaced, deleted after the manifest. */
	removed: string[];
	/** Files the snapshot should have and went out without, and why. */
	missing: string[];
}

/**
 * The month's snapshot: every entry as JSONL, CSV and SQLite, gzipped, with SHA256SUMS, and the
 * manifest last. A month that already has one keeps it, so running again changes nothing, and
 * running every night takes it on the first night of the month that gets that far.
 */
export async function runSnapshot(
	env: SnapshotEnv,
	options: SnapshotOptions
): Promise<SnapshotResult> {
	const date = (options.now?.() ?? new Date()).toISOString().slice(0, 10);
	const month = date.slice(0, 7);
	const folder = `${SNAPSHOT_PREFIX}${month}/`;

	const text = await readText(env.FILES, MANIFEST_KEY);
	const manifest = text === null ? null : parseManifest(text);
	const existing = manifest?.snapshots.find((s) => s.month === month);
	if (existing) {
		const present = await listAll(env.FILES, folder);
		if (existing.files.every((f) => present.get(folder + f.name)?.size === f.bytes)) {
			return { skipped: true, snapshot: existing, event: null, removed: [], missing: [] };
		}
	}

	if ((await exportHead(env.DB)).id === 0) {
		return {
			skipped: true,
			snapshot: existing ?? { month, date, files: [] },
			event: null,
			removed: [],
			missing: []
		};
	}

	const attempts = options.attempts ?? 3;
	let built: { files: Written[]; event: number; missing: string[] };
	for (let attempt = 1; ; attempt++) {
		try {
			built = await build(env, options, `${folder}gege-toli-${date}`, date);
			break;
		} catch (e) {
			if (!(e instanceof Moved) || attempt >= attempts) throw e;
		}
	}

	const name = (key: string) => key.slice(folder.length);
	const sums = built.files.map((w) => ({ name: name(w.key), bytes: w.bytes, sha256: w.sha256 }));
	const sumsWriter = new R2FileWriter(env.FILES, `${folder}SHA256SUMS`, { contentType: TEXT });
	await sumsWriter.write(renderSums(sums));
	const sumsFile = await sumsWriter.close();
	const files = [...sums, { name: 'SHA256SUMS', bytes: sumsFile.bytes, sha256: sumsFile.sha256 }]
		.map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 }))
		.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

	const snapshot: Snapshot = { month, date, files };
	// Read again just before writing, so the manifest never loses a month another run added.
	const latest = await readText(env.FILES, MANIFEST_KEY);
	const next = addSnapshot(latest === null ? null : parseManifest(latest), snapshot);
	await env.FILES.put(MANIFEST_KEY, renderManifest(next), {
		httpMetadata: { contentType: JSON_TYPE }
	});

	const keep = new Set(files.map((f) => folder + f.name));
	const removed = [...(await listAll(env.FILES, folder)).keys()].filter((k) => !keep.has(k));
	await deleteAll(env.FILES, removed);
	return { skipped: false, snapshot, event: built.event, removed, missing: built.missing };
}

/**
 * The largest SQLite file the job builds. sql.js holds the file in memory and copies it to export
 * it, beside its own 21 MiB of WebAssembly memory, so the job needs a little over twice this
 * under a Worker's 128 MB; past it the snapshot goes out without its SQLite file, and says so.
 */
export const SQLITE_BYTES = 40 * 1024 * 1024;

async function build(env: SnapshotEnv, options: SnapshotOptions, base: string, date: string) {
	const { DB: db, FILES: bucket } = env;
	const head = await exportHead(db);
	const budget = options.sqliteBytes ?? SQLITE_BYTES;
	const writer = (suffix: string) =>
		new R2FileWriter(bucket, `${base}${suffix}`, {
			contentType: GZIP,
			partBytes: options.partBytes
		});
	const jsonl = writer('.jsonl.gz');
	const csv = writer('.csv.gz');
	const sqliteFile = writer('.sqlite.gz');
	const writers = [jsonl, csv, sqliteFile];
	const jsonlGz = new GzipWriter((chunk) => jsonl.write(chunk));
	const csvGz = new GzipWriter((chunk) => csv.write(chunk));
	const sqliteGz = new GzipWriter((chunk) => sqliteFile.write(chunk));
	const gzips = [jsonlGz, csvGz, sqliteGz];

	// sql.js is half a megabyte of WebAssembly that only this job uses once a month.
	const { openSqlite } = await import('./sqlite.ts');
	let sqlite: SqliteBuilder | null = await openSqlite(options.wasm);
	const missing: string[] = [];
	const within = () => {
		if (sqlite && sqlite.size() > budget) {
			sqlite.close();
			sqlite = null;
			missing.push(`${base.slice(base.lastIndexOf('/') + 1)}.sqlite.gz: over ${budget} bytes`);
		}
	};
	try {
		await csvGz.write(CSV_HEADER);
		let words = 0;
		for await (const page of wordsAsOf(db, head, options.pageSize)) {
			await jsonlGz.write(page.map(wordLine).join(''));
			await csvGz.write(page.map(csvLine).join(''));
			sqlite?.addWords(page);
			within();
			words += page.length;
		}
		await jsonlGz.close();
		await csvGz.close();
		const files: Written[] = [await jsonl.close(), await csv.close()];

		if (sqlite) {
			const people = contributorList(await readUsers(db, options.pageSize));
			sqlite.addContributors(people);
			let events = 0;
			for await (const rows of eventsTo(db, head, options.pageSize)) {
				sqlite?.addEvents(rows.map(publicEvent));
				within();
				if (!sqlite) break;
				events += rows.length;
			}
			// Checked again here: TypeScript cannot see `within` clear it.
			const built = sqlite as SqliteBuilder | null;
			if (built) {
				const bytes = built.finish({
					event: head.id,
					hash: head.hash,
					at: head.at ?? '',
					date,
					words,
					contributors: people.length,
					events,
					license: 'CC BY 4.0'
				});
				// The file is the largest thing the job holds; the database behind it goes first.
				built.close();
				sqlite = null;
				await sqliteGz.write(bytes);
				await sqliteGz.close();
				files.push(await sqliteFile.close());
			}
		}
		if (!files.some((f) => f.key === sqliteFile.key)) {
			await sqliteGz.abort();
			await sqliteFile.abort();
		}
		return { files, event: head.id, missing };
	} catch (e) {
		sqlite?.close();
		await Promise.all(gzips.map((g) => g.abort(e)));
		await Promise.all(writers.map((w) => w.abort()));
		throw e;
	}
}
