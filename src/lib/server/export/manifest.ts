import type { FileSum } from './sums.ts';

export interface Snapshot {
	/** `YYYY-MM`, the folder under `snapshots/`. */
	month: string;
	/** `YYYY-MM-DD`, the day it was taken. */
	date: string;
	files: FileSum[];
}

/** `snapshots/manifest.json`. */
export interface Manifest {
	snapshots: Snapshot[];
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const HEX = /^[0-9a-f]{64}$/;

function snapshotProblem(s: unknown): string | null {
	if (typeof s !== 'object' || s === null) return 'a snapshot is not an object';
	const { month, date, files } = s as Record<string, unknown>;
	if (typeof month !== 'string' || !MONTH.test(month)) return 'a snapshot month is not YYYY-MM';
	if (typeof date !== 'string' || !DATE.test(date) || !date.startsWith(month)) {
		return `snapshot ${month}: date is not a day of that month`;
	}
	if (!Array.isArray(files)) return `snapshot ${month}: files is not a list`;
	for (const f of files as Record<string, unknown>[]) {
		if (
			typeof f?.name !== 'string' ||
			!Number.isInteger(f.bytes) ||
			typeof f.sha256 !== 'string' ||
			!HEX.test(f.sha256)
		) {
			return `snapshot ${month}: a file is not { name, bytes, sha256 }`;
		}
	}
	return null;
}

export function parseManifest(text: string): Manifest {
	const value = JSON.parse(text) as unknown;
	const list = (value as Manifest | null)?.snapshots;
	if (!Array.isArray(list)) throw new Error('manifest.json: no snapshots list');
	for (const s of list) {
		const problem = snapshotProblem(s);
		if (problem) throw new Error(`manifest.json: ${problem}`);
	}
	return { snapshots: list };
}

/** The manifest with this snapshot in it, replacing one of the same month; newest first. */
export function addSnapshot(manifest: Manifest | null, snapshot: Snapshot): Manifest {
	const problem = snapshotProblem(snapshot);
	if (problem) throw new Error(problem);
	const rest = (manifest?.snapshots ?? []).filter((s) => s.month !== snapshot.month);
	const snapshots = [...rest, snapshot].sort((a, b) => (a.month < b.month ? 1 : -1));
	return { snapshots };
}

export const renderManifest = (manifest: Manifest) =>
	JSON.stringify(
		{
			snapshots: manifest.snapshots.map((s) => ({
				month: s.month,
				date: s.date,
				files: s.files.map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 }))
			}))
		},
		null,
		'\t'
	) + '\n';
