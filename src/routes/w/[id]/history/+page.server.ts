import { diffWords } from '#lib/diff.ts';
import { entryPage } from '#lib/server/entry-page.ts';
import { history } from '#lib/server/entries.ts';
import { entryHistory } from '#lib/server/history.ts';
import { named } from '#lib/server/named.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Word } from '#lib/words.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const page = await entryPage(event);
	const db = bindings(event).DB;
	const { id } = page.word;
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
		...page,
		events,
		people: { ...page.people, ...story.people, ...more.people },
		entries: { ...story.entries, ...more.entries }
	};
}) satisfies PageServerLoad;
