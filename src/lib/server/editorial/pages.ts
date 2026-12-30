// What the editorial pages read besides suggestions themselves: the people they name, the
// review queue, the entries that may hold several words, and the entries a new word may
// already be.

import type { Duplicate, EntryLine } from '../../editorial/types.ts';
import { atLeast, type SessionUser } from '../../session.ts';
import type { Word } from '../../words.ts';
import { first, page, type Page } from '../db.ts';
import { entriesByBichig, getEntries } from '../entries.ts';
import { people } from '../people.ts';
import { lookupSpelling } from '../search.ts';
import {
	listSuggestions,
	SUGGESTION_COLUMNS,
	toSuggestion,
	type ListOptions,
	type SuggestionRow,
	type SuggestionSummary
} from './suggestions.ts';

/** The people a list of suggestions names: their authors and deciders. */
export const peopleOf = (db: D1Database, items: readonly SuggestionSummary[]) =>
	people(
		db,
		items.flatMap((s) => [s.actor, s.decidedBy, s.secondBy])
	);

const lineOf = (w: Word): EntryLine => ({
	id: w.id,
	bichig: w.bichig,
	roman: w.roman,
	cyrillic: w.cyrillic,
	status: w.status
});

/** The words that suggested definitions are of, by number: such a suggestion does not say its own. */
export async function definedIn(
	db: D1Database,
	items: readonly Pick<SuggestionSummary, 'kind' | 'wordId'>[]
): Promise<Record<number, EntryLine>> {
	const ids = items.flatMap((s) =>
		s.kind === 'definition' && s.wordId !== null ? [s.wordId] : []
	);
	const found = await getEntries(db, ids);
	return Object.fromEntries([...found].map(([id, { word }]) => [id, lineOf(word)]));
}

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

/** How many suggestions wait for `user`: a first look, and from an editor a decision or a second. */
export async function waitingFor(db: D1Database, user: Pick<SessionUser, 'id' | 'role'>) {
	const { open, proposed, pending } = await queueCounts(db, user.id);
	return atLeast(user.role, 'editor') ? open + proposed + pending : open;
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

export type { Duplicate, EntryLine };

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

/**
 * How many suggestions on one entry wait for a decision, and the tab of
 * `/suggestions` that lists the first of them (open before proposed before
 * pending), for an editor reading the entry.
 */
export async function waitingOn(
	db: D1Database,
	wordId: number
): Promise<{ count: number; tab: ListTab } | null> {
	const row = await first<{ open: number; proposed: number; pending: number }>(
		db,
		`SELECT
			COALESCE(SUM(state = 'open'), 0) AS open,
			COALESCE(SUM(state = 'proposed'), 0) AS proposed,
			COALESCE(SUM(state = 'pending'), 0) AS pending
		FROM suggestions WHERE word_id = ?`,
		wordId
	);
	if (!row) return null;
	const count = row.open + row.proposed + row.pending;
	if (count === 0) return null;
	const tab: ListTab = row.open > 0 ? 'open' : row.proposed > 0 ? 'proposed' : 'pending';
	return { count, tab };
}
