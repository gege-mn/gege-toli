import { error } from '@sveltejs/kit';
import { subjectOf } from '#lib/editorial/diff.ts';
import { listPath } from '#lib/editorial/paths.ts';
import type { Page } from '#lib/server/db.ts';
import { definitionsOf } from '#lib/server/definitions.ts';
import { deciding, decisions, type Place } from '#lib/server/editorial/deciding.ts';
import { getSuggestion } from '#lib/server/editorial/index.ts';
import {
	awaitingSecondFor,
	needsSplitEntries,
	queueCounts,
	suggestionsIn
} from '#lib/server/editorial/pages.ts';
import { formNumber } from '#lib/server/editorial/post.ts';
import type { Suggestion } from '#lib/server/editorial/suggestions.ts';
import { getEntry } from '#lib/server/entries.ts';
import { allowed, type GuardEvent } from '#lib/server/guard.ts';
import { numberQuery } from '#lib/server/params.ts';
import { people as peopleByIds } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import type { SessionUser } from '#lib/session.ts';
import type { Actions, PageServerLoad } from './$types';

const PAGE_SIZE = 30;
const TABS = ['open', 'proposed', 'pending', 'split'] as const;
type Tab = (typeof TABS)[number];

/** Which part of the queue the address names, and from where on. */
const partOf = (url: URL) => ({
	tab: TABS.find((tab) => tab === url.searchParams.get('tab')) ?? 'open',
	before: numberQuery(url, 'before')
});

/** One that waits, as the queue lists it: a suggestion by its number, or an entry. */
interface Waiting {
	id: number;
	bichig: string;
	cyrillic: string;
}

const waiting = (id: number, word: { bichig: string; cyrillic: string[] }): Waiting => ({
	id,
	bichig: word.bichig,
	cyrillic: word.cyrillic[0] ?? ''
});

async function queueOf(
	db: D1Database,
	user: SessionUser,
	tab: Tab,
	before: number | null
): Promise<Page<Waiting>> {
	const options = { before, limit: PAGE_SIZE };
	if (tab === 'split') {
		const { items, next } = await needsSplitEntries(db, options);
		return { items: items.map((entry) => waiting(entry.id, entry)), next };
	}
	const { items, next }: Page<Pick<Suggestion, 'id' | 'proposal'>> =
		tab === 'pending'
			? await awaitingSecondFor(db, user.id, options)
			: await suggestionsIn(db, tab, {}, options);
	return { items: items.map((s) => waiting(s.id, subjectOf(s))), next };
}

/** A suggestion with all there is to decide it by, and what this person may do with it. */
async function suggestionAt(db: D1Database, event: GuardEvent, n: number) {
	const { suggestion, diff, split, stale, current, status, entry, votes, comments } =
		await getSuggestion(db, event.locals.user, n);
	const [people, definitions] = await Promise.all([
		peopleByIds(db, [suggestion.actor, suggestion.decidedBy, suggestion.secondBy]),
		suggestion.wordId === null ? [] : definitionsOf(db, suggestion.wordId)
	]);
	return {
		view: { suggestion, diff, split, stale, current, status },
		people,
		definitions,
		votes,
		comments: comments.filter((c) => !c.hidden).length,
		/** The entry's version now, where it has changed since. */
		version: stale ? (entry?.version ?? null) : null,
		offer: deciding(event, suggestion, entry)
	};
}

async function entryAt(db: D1Database, id: number) {
	const [entry, definitions] = await Promise.all([getEntry(db, id), definitionsOf(db, id)]);
	return entry && { word: entry.word, definitions };
}

export const load = (async (event) => {
	const user = allowed(event, 'see-queue');
	const db = bindings(event).DB;
	const { tab, before } = partOf(event.url);
	const [counts, queue] = await Promise.all([
		queueCounts(db, user.id),
		queueOf(db, user, tab, before)
	]);
	const asked = numberQuery(event.url, 'at');
	const at = (queue.items.find((one) => one.id === asked) ?? queue.items[0])?.id ?? null;
	return {
		tab,
		before,
		counts,
		// Editors decide and split; a reviewer sees the same queue and does their part of it.
		editor: can({ ...user, passkeyFresh: true }, 'decide'),
		queue: queue.items,
		next: queue.next,
		at,
		suggestion: at === null || tab === 'split' ? null : await suggestionAt(db, event, at),
		entry: at === null || tab !== 'split' ? null : await entryAt(db, at),
		done: event.url.searchParams.get('done')
	};
}) satisfies PageServerLoad;

/** The queue decides the one it shows, and goes on to the one after it. */
const inQueue: Place = {
	number: (_, data) => formNumber(data, 'n') ?? error(404, 'No such suggestion'),
	back: (event, _, done, data) =>
		listPath('/review', { ...partOf(event.url), at: formNumber(data, 'next'), done })
};

export const actions: Actions = decisions(inQueue);
