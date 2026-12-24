import { dayOf } from '../day.ts';
import { parseManifest, type Manifest } from './export/manifest.ts';
import type { Head } from './export/head.ts';

import { HEAD_KEY, MANIFEST_KEY } from './export/keys.ts';

type Files = Pick<R2Bucket, 'get'>;

async function readText(files: Files | undefined, key: string): Promise<string | null> {
	const object = await files?.get(key);
	return object ? object.text() : null;
}

/** The snapshots taken so far, newest first, or null before the first (or if the list is unreadable). */
export async function readManifest(files: Files | undefined): Promise<Manifest | null> {
	const text = await readText(files, MANIFEST_KEY);
	if (text === null) return null;
	try {
		return parseManifest(text);
	} catch (e) {
		console.error(`${MANIFEST_KEY}:`, e);
		return null;
	}
}

/** What last night's export holds, or null before the first. */
export async function readHead(files: Files | undefined): Promise<Head | null> {
	const text = await readText(files, HEAD_KEY);
	if (text === null) return null;
	try {
		const head = JSON.parse(text) as Head;
		return Array.isArray(head?.files) ? head : null;
	} catch (e) {
		console.error(`${HEAD_KEY}:`, e);
		return null;
	}
}

const FORMATS = ['jsonl', 'csv', 'sqlite'] as const;
export type Format = (typeof FORMATS)[number];

const FORMAT_NAMES: Readonly<Record<Format, string>> = {
	jsonl: 'JSONL',
	csv: 'CSV',
	sqlite: 'SQLite'
};

export interface FileLink {
	name: string;
	href: string;
	bytes: number;
	sha256: string;
}

export interface SnapshotFile extends FileLink {
	format: Format;
	/** The format's name, as it is written: `JSONL`, `CSV`, `SQLite`. */
	label: string;
}

export interface SnapshotView {
	month: string;
	date: string;
	files: SnapshotFile[];
	/** The `SHA256SUMS` beside the files, as `sha256sum -c` reads it. */
	sums: string;
}

const formatOf = (name: string): Format | null =>
	FORMATS.find((f) => name.endsWith(`.${f}.gz`)) ?? null;

/** `/dl/<path>` serves `snapshots/<path>` from R2. */
const snapshotHref = (month: string, name: string) =>
	`/dl/${encodeURIComponent(month)}/${encodeURIComponent(name)}`;

export function snapshotViews(manifest: Manifest | null): SnapshotView[] {
	return (manifest?.snapshots ?? []).map((s) => ({
		month: s.month,
		date: s.date,
		files: s.files
			.flatMap((f) => {
				const format = formatOf(f.name);
				return format
					? [{ ...f, format, label: FORMAT_NAMES[format], href: snapshotHref(s.month, f.name) }]
					: [];
			})
			.sort((a, b) => FORMATS.indexOf(a.format) - FORMATS.indexOf(b.format)),
		sums: snapshotHref(s.month, 'SHA256SUMS')
	}));
}

export interface ExportView {
	exported: string;
	event: number;
	hash: string;
	words: number;
	contributors: number;
	events: number;
	head: string;
	shards: FileLink[];
	people: FileLink[];
	/** The files of the event log, the newest first. */
	months: FileLink[];
}

const dataHref = (name: string) => `/data/${name.split('/').map(encodeURIComponent).join('/')}`;

export function exportView(head: Head | null): ExportView | null {
	if (!head) return null;
	const link = (f: Head['files'][number]): FileLink => ({ ...f, href: dataHref(f.name) });
	const under = (prefix: string) => head.files.filter((f) => f.name.startsWith(prefix)).map(link);
	return {
		exported: head.exported,
		event: head.event,
		hash: head.hash,
		words: head.words,
		contributors: head.contributors,
		events: head.events,
		head: '/data/head.json',
		shards: under('words/'),
		people: head.files.filter((f) => f.name === 'contributors.jsonl').map(link),
		// Newest first: what a visitor coming back wants is at the top.
		months: under('events/').reverse()
	};
}

/**
 * The day of the next snapshot: today if it is the 1st in Ulaanbaatar, else the 1st of next month.
 * The cron runs at 03:15 UTC, 11:15 there, so its day is the same in both.
 */
export function nextSnapshotDay(now: Date): string {
	const today = dayOf(now);
	const [year, month, day] = today.split('-').map(Number);
	if (day === 1) return today;
	return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
}
