import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { waitingOn } from '#lib/server/editorial/pages.ts';
import { positive } from '#lib/server/params.ts';
import { getEntry } from '#lib/server/entries.ts';
import { entryContext } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import { atLeast } from '#lib/session.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const id = positive(event.params.id);
	if (id === null) error(404);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404);
	publicPage(event);
	const user = event.locals.user;
	return {
		word: entry.word,
		needsSplit: entry.needsSplit,
		updatedAt: entry.updatedAt,
		// For an editor: the suggestions on this entry still waiting for a decision.
		waiting: user && atLeast(user.role, 'editor') ? await waitingOn(db, id) : null,
		...(await entryContext(db, entry))
	};
}) satisfies PageServerLoad;
