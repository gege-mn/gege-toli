import { eventFile, formatEvent, type LogEvent } from '../../events/event.ts';

/** A row of the `events` table. */
export interface EventRow {
	id: number;
	at: string;
	actor: number;
	type: string;
	word_id: number | null;
	suggestion_id: number | null;
	subject: number | null;
	data: string;
	reason: string | null;
	prev_hash: string;
	hash: string;
}

export function publicEvent(row: EventRow): LogEvent {
	const data: unknown = JSON.parse(row.data);
	if (typeof data !== 'object' || data === null || Array.isArray(data)) {
		throw new Error(`event ${row.id}: data is not a JSON object`);
	}
	// The hash covers the stored text; the file can carry only the parsed object, so the two
	// must re-serialize identically or nobody could check the hash from the file.
	if (JSON.stringify(data) !== row.data) {
		throw new Error(`event ${row.id}: data is not in JSON.stringify form`);
	}
	return {
		id: row.id,
		at: row.at,
		actor: row.actor,
		type: row.type,
		word: row.word_id ?? undefined,
		suggestion: row.suggestion_id ?? undefined,
		subject: row.subject ?? undefined,
		data: data as Record<string, unknown>,
		reason: row.reason ?? undefined,
		prev: row.prev_hash,
		hash: row.hash
	};
}

/** Rows in id order → `<YYYY-MM>.jsonl` → contents, one file per UTC month. */
export function renderEvents(rows: Iterable<EventRow>): Map<string, string> {
	const lines = new Map<string, string[]>();
	for (const row of rows) {
		const name = eventFile(row.at);
		const list = lines.get(name) ?? [];
		if (list.length === 0) lines.set(name, list);
		list.push(formatEvent(publicEvent(row)) + '\n');
	}
	return new Map([...lines].map(([name, list]) => [name, list.join('')]));
}
