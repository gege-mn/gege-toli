// What the sync workflow checks before it replaces data/ and the changes to the
// definitions with the site's export: that the export continues the log the
// repository already has, and definitions/changes.jsonl, which grows with it. A
// site that rewrote or shortened its log (by a bug, a restore from an old
// backup, or someone with the database) would otherwise have the repository
// follow it, and the mirror would stop being a witness.

import { eventFile } from './event.ts';

/**
 * One side: `head.json` as text (null when there is none), the event files by name, and
 * `definitions/changes.jsonl` (null while no definition has changed).
 */
export interface SyncSide {
	head: string | null;
	events: ReadonlyMap<string, string>;
	changes: string | null;
}

function readHead(text: string | null, which: string, out: string[]) {
	if (text === null) return null;
	try {
		const h = JSON.parse(text) as { event?: unknown; hash?: unknown };
		if (Number.isInteger(h.event) && (h.event as number) >= 0 && typeof h.hash === 'string') {
			return { event: h.event as number, hash: h.hash };
		}
	} catch {
		// reported below
	}
	out.push(`${which} head.json is not a head`);
	return null;
}

/** The event `id`'s line as written in the file it belongs in, or null. */
function lineOf(events: ReadonlyMap<string, string>, id: number) {
	const text = events.get(eventFile(id)) ?? '';
	const start = `\n${text}`.indexOf(`\n{"id":${id},`);
	if (start < 0) return null;
	const end = text.indexOf('\n', start);
	return text.slice(start, end < 0 ? undefined : end);
}

/**
 * What stops the export from replacing the repository's copy: the new head
 * behind the committed one, the committed head's event missing or changed, a
 * file before its own changed in any byte or gone, or its own not continued,
 * and the same of the changes to the definitions. Empty when the export only
 * adds to both.
 */
export function checkSync(committed: SyncSide, incoming: SyncSide): string[] {
	const out: string[] = [];
	const ours = readHead(committed.head, 'the committed', out);
	const theirs = readHead(incoming.head, "the site's", out);
	if (incoming.head === null) out.push("the site's export has no head.json");
	if (out.length > 0) return out;
	if (committed.changes !== null) {
		if (incoming.changes === null) out.push("changes.jsonl is gone from the site's export");
		else if (!incoming.changes.startsWith(committed.changes)) {
			out.push('changes.jsonl does not continue the committed file');
		}
	}
	if (ours === null || theirs === null || ours.event === 0) return out;

	if (theirs.event < ours.event) {
		out.push(`the site is at event ${theirs.event}, behind the committed event ${ours.event}`);
	}
	const last = eventFile(ours.event);
	const found = lineOf(incoming.events, ours.event);
	const hash = (line: string) => (JSON.parse(line) as { hash?: unknown }).hash;
	if (found === null) {
		out.push(`the committed head, event ${ours.event}, is not in the site's ${last}`);
	} else if (hash(found) !== ours.hash) {
		out.push(`event ${ours.event} has another hash on the site than the committed head's`);
	}

	const kept = lineOf(committed.events, ours.event);
	if (committed.events.size > 0 && kept === null) {
		out.push(`the committed head, event ${ours.event}, is not in the committed ${last}`);
	}
	if (kept !== null && found !== null && kept !== found) {
		out.push(`event ${ours.event} is written differently on the site`);
	}

	for (const [file, text] of [...committed.events].sort(([a], [b]) => a.localeCompare(b))) {
		const theirsText = incoming.events.get(file);
		if (theirsText === undefined) {
			out.push(`${file} is gone from the site's export`);
		} else if (file < last) {
			if (theirsText !== text) out.push(`${file}, a file before the head's, changed`);
		} else if (file === last) {
			if (!theirsText.startsWith(text)) out.push(`${file} does not continue the committed file`);
		} else {
			out.push(`${file} is after the committed head's file`);
		}
	}
	return out;
}
