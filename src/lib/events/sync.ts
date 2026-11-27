// What the sync workflow checks before it replaces data/ with the site's
// export: that the export continues the log the repository already has. A
// site that rewrote or shortened its log (by a bug, a restore from an old
// backup, or someone with the database) would otherwise have the repository
// follow it, and the mirror would stop being a witness.

/** One side: `head.json` as text (null when there is none) and the event files by name. */
export interface SyncSide {
	head: string | null;
	events: ReadonlyMap<string, string>;
}

const MONTH = /^(\d{4}-\d{2})\.jsonl$/;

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

/** The event `id`'s line as written, and its file, or null. */
function findEvent(events: ReadonlyMap<string, string>, id: number) {
	const prefix = `{"id":${id},`;
	for (const [file, text] of events) {
		for (const line of text.split('\n')) {
			if (line.startsWith(prefix)) return { file, line };
		}
	}
	return null;
}

/**
 * What stops the export from replacing the repository's copy: the new head
 * behind the committed one, the committed head's event missing or changed, a
 * month before it changed in any byte or gone, or its own month not continued.
 * Empty when the export only adds to the log.
 */
export function checkSync(committed: SyncSide, incoming: SyncSide): string[] {
	const out: string[] = [];
	const ours = readHead(committed.head, 'the committed', out);
	const theirs = readHead(incoming.head, "the site's", out);
	if (incoming.head === null) out.push("the site's export has no head.json");
	if (out.length > 0 || ours === null || theirs === null) return out;
	if (ours.event === 0) return out;

	if (theirs.event < ours.event) {
		out.push(`the site is at event ${theirs.event}, behind the committed event ${ours.event}`);
	}
	const found = findEvent(incoming.events, ours.event);
	const hash = (line: string) => (JSON.parse(line) as { hash?: unknown }).hash;
	if (!found) {
		out.push(`the committed head, event ${ours.event}, is not in the site's event files`);
	} else if (hash(found.line) !== ours.hash) {
		out.push(`event ${ours.event} has another hash on the site than the committed head's`);
	}

	const kept = findEvent(committed.events, ours.event);
	if (committed.events.size > 0 && !kept) {
		out.push(`the committed head, event ${ours.event}, is not in the committed event files`);
	}
	if (kept && found && kept.line !== found.line) {
		out.push(`event ${ours.event} is written differently on the site`);
	}
	if (kept && found && kept.file !== found.file) {
		out.push(`event ${ours.event} moved from ${kept.file} to ${found.file}`);
	}

	const headMonth = kept?.file ?? found?.file ?? null;
	for (const [file, text] of [...committed.events].sort(([a], [b]) => a.localeCompare(b))) {
		if (!MONTH.test(file)) continue;
		const theirsText = incoming.events.get(file);
		if (theirsText === undefined) {
			out.push(`${file} is gone from the site's export`);
		} else if (headMonth !== null && file < headMonth) {
			if (theirsText !== text) out.push(`${file}, a month before the head's, changed`);
		} else if (file === headMonth) {
			if (!theirsText.startsWith(text)) out.push(`${file} does not continue the committed file`);
		} else {
			out.push(`${file} is after the month of the committed head`);
		}
	}
	return out;
}
