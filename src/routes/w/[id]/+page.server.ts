import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { definitionsOf } from '#lib/server/definitions.ts';
import { waitingOn } from '#lib/server/editorial/pages.ts';
import { positive } from '#lib/server/params.ts';
import { getEntry } from '#lib/server/entries.ts';
import { entryContext } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import { relatedTo } from '#lib/server/related.ts';
import { shelfAround, SIDE } from '#lib/server/shelf.ts';
import { atLeast } from '#lib/session.ts';
import type { Word } from '#lib/words.ts';
import type { PageServerLoad } from './$types';

/** An entry's shelf; a rejected one's is open at the right spelling it leads to. */
async function shelfOf(
	db: D1Database,
	word: Word,
	context: Awaited<ReturnType<typeof entryContext>>
) {
	const right = context.onward ?? context.replacement;
	const entry = right && (await getEntry(db, right.id));
	return shelfAround(db, entry?.word ?? word, SIDE, SIDE);
}

export const load = (async (event) => {
	const id = positive(event.params.id);
	if (id === null) error(404);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404);
	publicPage(event);
	const user = event.locals.user;
	const context = entryContext(db, entry);
	const [waiting, around, related, definitions, shelf] = await Promise.all([
		// For an editor: the suggestions on this entry still waiting for a decision.
		user && atLeast(user.role, 'editor') ? waitingOn(db, id) : null,
		context,
		relatedTo(db, entry.word),
		definitionsOf(db, id),
		context.then((c) => shelfOf(db, entry.word, c))
	]);
	return {
		word: entry.word,
		needsSplit: entry.needsSplit,
		updatedAt: entry.updatedAt,
		waiting,
		...around,
		...related,
		definitions,
		shelf
	};
}) satisfies PageServerLoad;
