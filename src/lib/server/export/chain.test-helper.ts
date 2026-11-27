import { GENESIS, eventHash } from '../../events/hash.ts';
import type { EventRow } from './events.ts';

export type Draft = Partial<Omit<EventRow, 'data' | 'prev_hash' | 'hash'>> & {
	data?: Record<string, unknown>;
};

/** Event rows with correct ids, times and hashes, as the events table would hold them. */
export async function chain(
	drafts: Draft[],
	start = { id: 0, hash: GENESIS }
): Promise<EventRow[]> {
	const rows: EventRow[] = [];
	let prev = start;
	for (const d of drafts) {
		const id = d.id ?? prev.id + 1;
		const fields = {
			id,
			at: d.at ?? `2026-11-27T00:00:${String(id % 60).padStart(2, '0')}.000Z`,
			actor: d.actor ?? 1,
			type: d.type ?? 'suggestion.propose',
			word_id: d.word_id ?? null,
			suggestion_id: d.suggestion_id ?? null,
			subject: d.subject ?? null,
			data: JSON.stringify(d.data ?? {}),
			reason: d.reason ?? null,
			prev_hash: prev.hash
		};
		const row = { ...fields, hash: await eventHash(fields) };
		rows.push(row);
		prev = { id, hash: row.hash };
	}
	return rows;
}
