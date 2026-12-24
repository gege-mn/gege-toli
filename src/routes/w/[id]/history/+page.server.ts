import { error } from '@sveltejs/kit';
import { diffWords } from '#lib/diff.ts';
import { publicPage } from '#lib/server/cache.ts';
import { getEntry, history } from '#lib/server/entries.ts';
import { entryHistory } from '#lib/server/history.ts';
import { named } from '#lib/server/named.ts';
import { positive } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Word } from '#lib/words.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const id = positive(event.params.id);
	if (id === null) error(404);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404);
	publicPage(event);
	const [story, stored] = await Promise.all([entryHistory(db, id), history(db, id)]);
	const docs = new Map(stored.map((e) => [e.id, (e.data as { doc?: Word } | null)?.doc]));
	const events = story.events.map((e) => {
		const doc = e.changes && docs.get(e.id);
		return { ...e, state: doc ? diffWords(null, doc) : undefined };
	});
	const more = await named(
		db,
		events.flatMap((e) => [...(e.changes ?? []), ...(e.state ?? [])])
	);
	return {
		word: entry.word,
		events,
		people: { ...story.people, ...more.people },
		entries: { ...story.entries, ...more.entries }
	};
}) satisfies PageServerLoad;
