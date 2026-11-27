// What the editorial pages read besides suggestions themselves: the people they name, the
// review queue, the entries that may hold several words, and the entries a new word may
// already be.

import type { Contributor } from '../../contributors.ts';
import type { Duplicate, EntryLine, PersonView } from '../../editorial/types.ts';
import type { Word } from '../../words.ts';
import { all, first, page, type Page } from '../db.ts';
import { entriesByBichig } from '../entries.ts';
import { lookupSpelling } from '../search.ts';
import {
	LIVE,
	listSuggestions,
	SUGGESTION_COLUMNS,
	toSuggestion,
	type ListOptions,
	type SuggestionRow,
	type SuggestionSummary
} from './suggestions.ts';

/** The people `ids` name, each once; a number with no row is shown by number. */
export async function peopleByIds(
	db: D1Database,
	ids: readonly (number | null | undefined)[]
): Promise<Record<number, PersonView>> {
	const want = [...new Set(ids.filter((id): id is number => typeof id === 'number'))];
	const out: Record<number, PersonView> = {};
	for (const id of want) out[id] = { id, name: null };
	for (let i = 0; i < want.length; i += 100) {
		const chunk = want.slice(i, i + 100);
		const rows = await all<{ id: number; name: string | null; display: string }>(
			db,
			`SELECT id, name, display FROM users WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const r of rows) {
			out[r.id] = {
				id: r.id,
				name: r.display === 'named' && r.name ? (JSON.parse(r.name) as Contributor['name']) : null
			};
		}
	}
	return out;
}

/** The people a list of suggestions names: their authors and deciders. */
export const peopleOf = (db: D1Database, items: readonly SuggestionSummary[]) =>
	peopleByIds(
		db,
		items.flatMap((s) => [s.actor, s.decidedBy, s.secondBy])
	);

export const lineOf = (w: Word): EntryLine => ({
	id: w.id,
	bichig: w.bichig,
	roman: w.roman,
	cyrillic: w.cyrillic,
	status: w.status
});

/** Entries that may hold several words, by number, newest first. */
export async function needsSplitEntries(
	db: D1Database,
	options: ListOptions = {}
): Promise<Page<EntryLine>> {
	const p = await page<{ id: number; doc: string }>(
		db,
		'SELECT id, doc FROM words WHERE needs_split = 1 AND {where}',
		[],
		options
	);
	return { items: p.items.map((r) => lineOf(JSON.parse(r.doc) as Word)), next: p.next };
}

/**
 * Accepted by one editor and waiting for a second, without those `viewer` accepted: they cannot
 * be the second on their own.
 */
export async function awaitingSecondFor(
	db: D1Database,
	viewer: number,
	options: ListOptions = {}
): Promise<Page<SuggestionSummary>> {
	const p = await page<SuggestionRow & { up: number; down: number; comment_count: number }>(
		db,
		`SELECT ${SUGGESTION_COLUMNS.join(', ')},
		(SELECT COUNT(*) FROM votes v WHERE v.suggestion_id = suggestions.id AND v.value = 1) AS up,
		(SELECT COUNT(*) FROM votes v WHERE v.suggestion_id = suggestions.id AND v.value = -1) AS down,
		(SELECT COUNT(*) FROM comments c WHERE c.suggestion_id = suggestions.id AND c.hidden_at IS NULL)
			AS comment_count
		FROM suggestions WHERE state = 'pending' AND (decided_by IS NULL OR decided_by != ?) AND {where}`,
		[viewer],
		options
	);
	return {
		items: p.items.map((r) => ({
			...toSuggestion(r),
			up: r.up,
			down: r.down,
			comments: r.comment_count
		})),
		next: p.next
	};
}

export interface QueueCounts {
	open: number;
	proposed: number;
	pending: number;
	split: number;
}

/** How many wait in each part of the review queue, for `viewer`. */
export async function queueCounts(db: D1Database, viewer: number): Promise<QueueCounts> {
	const row = await first<QueueCounts>(
		db,
		`SELECT
			(SELECT COUNT(*) FROM suggestions WHERE state = 'open') AS open,
			(SELECT COUNT(*) FROM suggestions WHERE state = 'proposed') AS proposed,
			(SELECT COUNT(*) FROM suggestions WHERE state = 'pending'
				AND (decided_by IS NULL OR decided_by != ?)) AS pending,
			(SELECT COUNT(*) FROM words WHERE needs_split = 1) AS split`,
		viewer
	);
	return {
		open: row?.open ?? 0,
		proposed: row?.proposed ?? 0,
		pending: row?.pending ?? 0,
		split: row?.split ?? 0
	};
}

/** The tabs of `/suggestions`, and which states each lists. */
export const LIST_TABS = {
	open: ['open'],
	proposed: ['proposed'],
	pending: ['pending'],
	decided: ['accepted', 'rejected', 'withdrawn']
} as const;
export type ListTab = keyof typeof LIST_TABS;
export const isListTab = (v: unknown): v is ListTab => typeof v === 'string' && v in LIST_TABS;

/** One tab of `/suggestions`, filtered by entry and person. */
export const suggestionsIn = (
	db: D1Database,
	tab: ListTab,
	filter: { wordId?: number; actor?: number },
	options: ListOptions
) => listSuggestions(db, { states: LIST_TABS[tab], ...filter }, options);

export { LIVE };
export type { Duplicate, EntryLine, PersonView };

/**
 * The live entries spelled the same as a new word, in bichig (exactly, as written) or in any of
 * its Cyrillic spellings (as a headword or another spelling). At most five Cyrillic spellings are
 * looked up.
 */
export async function duplicatesOf(
	db: D1Database,
	bichig: string | null,
	cyrillic: readonly string[]
): Promise<Duplicate[]> {
	const found = new Map<number, Duplicate>();
	const add = (line: EntryLine, by: 'bichig' | 'cyrillic') => {
		if (line.status === 'rejected') return;
		const had = found.get(line.id);
		if (had) {
			if (!had.same.includes(by)) had.same.push(by);
		} else found.set(line.id, { ...line, same: [by] });
	};
	if (bichig) for (const e of await entriesByBichig(db, bichig)) add(lineOf(e.word), 'bichig');
	for (const c of [...new Set(cyrillic.filter((c) => c !== ''))].slice(0, 5)) {
		const { hits } = await lookupSpelling(db, c);
		for (const h of hits) {
			add(
				{ id: h.id, bichig: h.bichig, roman: h.roman, cyrillic: h.cyrillic, status: h.status },
				'cyrillic'
			);
		}
	}
	return [...found.values()].sort((a, b) => a.id - b.id).slice(0, 20);
}
