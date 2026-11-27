import { error } from '@sveltejs/kit';
import { publicPage, positive } from '#lib/server/cache.ts';
import { getEntry } from '#lib/server/entries.ts';
import { entryContext } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const id = positive(event.params.id);
	if (id === null) error(404);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404);
	publicPage(event);
	return {
		word: entry.word,
		needsSplit: entry.needsSplit,
		updatedAt: entry.updatedAt,
		...(await entryContext(db, entry))
	};
}) satisfies PageServerLoad;
