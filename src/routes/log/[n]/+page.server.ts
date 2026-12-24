import { error } from '@sveltejs/kit';
import type { EntryLink } from '#lib/history.ts';
import { publicPage } from '#lib/server/cache.ts';
import { entryHistory, logEvent } from '#lib/server/history.ts';
import { named } from '#lib/server/named.ts';
import { positive } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const n = positive(event.params.n);
	if (n === null) error(404);
	const db = bindings(event).DB;
	const found = await logEvent(db, n);
	if (!found) error(404);
	publicPage(event, 300);
	// What it did to its entry is told from the state before it.
	const { wordId } = found.event;
	const story = wordId === null ? null : await entryHistory(db, wordId);
	const changes = story?.events.find((e) => e.id === n)?.changes ?? [];
	const more = await named(db, changes);
	const entries: Record<number, EntryLink> = {
		...story?.entries,
		...more.entries,
		...found.entries
	};
	return {
		...found,
		changes,
		people: { ...found.people, ...more.people },
		entries
	};
}) satisfies PageServerLoad;
