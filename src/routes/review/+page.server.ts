import { error } from '@sveltejs/kit';
import { subjectOf } from '#lib/editorial/diff.ts';
import { listPath } from '#lib/editorial/paths.ts';
import type { Page } from '#lib/server/db.ts';
import { definitionsOf } from '#lib/server/definitions.ts';
import { confirming, deciding, decisions, type Place } from '#lib/server/editorial/deciding.ts';
import { getSuggestion } from '#lib/server/editorial/index.ts';
import {
	awaitingSecondFor,
	needsSplitEntries,
	queueCounts,
	suggestionsIn
} from '#lib/server/editorial/pages.ts';
import { formNumber } from '#lib/server/editorial/post.ts';
import type { Suggestion } from '#lib/server/editorial/suggestions.ts';
import {
	checkedToday,
	lastConfirmed,
	uncheckedFrom,
	uncheckedSet
} from '#lib/server/editorial/unchecked.ts';
import { getEntry } from '#lib/server/entries.ts';
import { allowed, andBack, PASSKEY_CHECK, type GuardEvent } from '#lib/server/guard.ts';
import { numberQuery } from '#lib/server/params.ts';
import { people as peopleByIds } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import type { SessionUser } from '#lib/session.ts';
import type { Actions, PageServerLoad } from './$types';

const PAGE_SIZE = 30;
const TABS = ['open', 'proposed', 'pending', 'split', 'unchecked'] as const;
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

/** One part of the queue, newest first. */
async function queueOf(
	db: D1Database,
	user: SessionUser,
	tab: Exclude<Tab, 'unchecked'>,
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
	const { suggestion, diff, split, stale, current, was, entry, votes, comments } =
		await getSuggestion(db, event.locals.user, n);
	const [people, definitions] = await Promise.all([
		peopleByIds(db, [suggestion.actor, suggestion.decidedBy, suggestion.secondBy]),
		suggestion.wordId === null ? [] : definitionsOf(db, suggestion.wordId)
	]);
	return {
		view: { suggestion, diff, split, stale, current, was },
		people,
		definitions,
		votes,
		comments: comments.filter((c) => !c.hidden).length,
		/** The entry's version now, where it has changed since. */
		version: stale ? (entry?.version ?? null) : null,
		offer: deciding(event, suggestion, entry)
	};
}

/** The unchecked entries, on from the one asked for or from the one this editor confirmed last. */
async function uncheckedOf(db: D1Database, user: SessionUser, url: URL) {
	const set = uncheckedSet(url.searchParams.get('set'));
	const from = numberQuery(url, 'at') ?? (set ? null : await lastConfirmed(db, user.id));
	const found = await uncheckedFrom(db, { from, set: set ?? undefined }, PAGE_SIZE);
	return {
		set: found.set,
		items: found.words.map((word) => waiting(word.id, word)),
		back: found.back
	};
}

async function entryAt(db: D1Database, id: number) {
	const [entry, definitions] = await Promise.all([getEntry(db, id), definitionsOf(db, id)]);
	return entry && { word: entry.word, version: entry.version, definitions };
}

/** How the address says that the entry it is open at has just been vouched for. */
const VOUCHED = 'confirmed';

/** The entry that was vouched for just now: it stays on the page until another is asked for. */
async function vouchedAt(db: D1Database, url: URL) {
	const id = url.searchParams.get('done') === VOUCHED ? numberQuery(url, 'at') : null;
	const entry = id === null ? null : await entryAt(db, id);
	return entry && ['checked', 'verified'].includes(entry.word.status) ? entry : null;
}

type EntryAt = Awaited<ReturnType<typeof entryAt>>;

/** An entry to be checked, or `vouched` for, with the one after it, which the page holds ready. */
async function checking(
	event: GuardEvent,
	db: D1Database,
	user: SessionUser,
	vouched: EntryAt,
	ids: number[]
) {
	const [[first, second], today] = await Promise.all([
		Promise.all(ids.slice(0, vouched ? 1 : 2).map((id) => entryAt(db, id))),
		checkedToday(db, user.id)
	]);
	const [one, upcoming] = vouched ? [vouched, first] : [first, second];
	return (
		one && {
			one,
			vouched: vouched !== null,
			upcoming: upcoming ?? null,
			today,
			passkeyHref: user.passkeyFresh ? null : andBack(event.url, PASSKEY_CHECK)
		}
	);
}

export const load = (async (event) => {
	const user = allowed(event, 'see-queue');
	const db = bindings(event).DB;
	// Editors decide, split and confirm; a reviewer sees the same queue and does their part of it.
	const editor = can({ ...user, passkeyFresh: true }, 'decide');
	const part = partOf(event.url);
	const { before } = part;
	const tab = part.tab === 'unchecked' && !editor ? 'open' : part.tab;
	const entries = tab === 'split' || tab === 'unchecked';
	const [counts, vouched, { items, ...list }] = await Promise.all([
		queueCounts(db, user.id),
		entries ? vouchedAt(db, event.url) : null,
		tab === 'unchecked'
			? uncheckedOf(db, user, event.url).then((found) => ({ ...found, next: null }))
			: queueOf(db, user, tab, before).then((found) => ({ ...found, set: null, back: null }))
	]);
	// The one asked for or, once that is seen to, the one after it.
	const asked = numberQuery(event.url, 'at');
	const later =
		tab === 'unchecked' ? 0 : items.findIndex((one) => asked !== null && one.id <= asked);
	const place = Math.max(0, later);
	const at = vouched?.word.id ?? items[place]?.id ?? null;
	return {
		tab,
		before,
		counts,
		editor,
		queue: items,
		/** Which of the unchecked entries these are, and the one before the first of them. */
		set: list.set,
		back: list.back,
		next: list.next,
		at,
		/** Where in the queue the ones after it begin. */
		rest: vouched ? place : place + 1,
		suggestion: at === null || entries ? null : await suggestionAt(db, event, at),
		entry:
			at === null || !entries
				? null
				: await checking(
						event,
						db,
						user,
						vouched,
						items.slice(place).map((one) => one.id)
					),
		done: event.url.searchParams.get('done')
	};
}) satisfies PageServerLoad;

/** The queue decides the one it shows, and goes on to the one after it. */
const inQueue: Place = {
	number: (_, data) => formNumber(data, 'n') ?? error(404, 'No such suggestion'),
	back: (event, n, done, data) =>
		listPath('/review', { ...partOf(event.url), at: formNumber(data, 'next') ?? n, done })
};

export const actions: Actions = {
	...decisions(inQueue),
	// An unchecked entry is right as it stands. It stays on the page, which says so.
	...confirming({
		...inQueue,
		back: (event, n) => listPath('/review', { ...partOf(event.url), at: n, done: VOUCHED })
	})
};
