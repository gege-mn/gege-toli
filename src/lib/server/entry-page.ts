// What the pages about one entry are given, its own and its history's: the word stands in the
// same frame on both.

import { error, type RequestEvent } from '@sveltejs/kit';
import { atLeast } from '../session.ts';
import type { Word } from '../words.ts';
import { publicPage } from './cache.ts';
import { definitionsOf } from './definitions.ts';
import { waitingOn } from './editorial/pages.ts';
import { getEntry } from './entries.ts';
import { entryContext } from './history.ts';
import { positive } from './params.ts';
import { people } from './people.ts';
import { entriesOfPhrases, insideOf } from './phrases.ts';
import { bindings } from './platform.ts';
import { relatedTo } from './related.ts';
import { shelfAround, SIDE } from './shelf.ts';

type EntryEvent = Pick<RequestEvent<{ id: string }>, 'params' | 'locals' | 'setHeaders'> & {
	platform?: Readonly<App.Platform>;
};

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

export async function entryPage(event: EntryEvent) {
	const id = positive(event.params.id);
	if (id === null) error(404);
	const db = bindings(event).DB;
	const entry = await getEntry(db, id);
	if (!entry) error(404);
	publicPage(event);
	const user = event.locals.user;
	const { word } = entry;
	const context = entryContext(db, entry);
	const own = definitionsOf(db, id);
	const [waiting, around, related, definitions, writers, phraseEntries, inside, shelf] =
		await Promise.all([
			// For an editor: the suggestions on this entry still waiting for a decision.
			user && atLeast(user.role, 'editor') ? waitingOn(db, id) : null,
			context,
			relatedTo(db, word),
			own,
			own.then((list) =>
				people(
					db,
					list.flatMap((definition) => definition.writers)
				)
			),
			own.then((list) => {
				const phrases = list.flatMap(({ senses }) =>
					senses.flatMap((sense) => sense.phrases ?? [])
				);
				return entriesOfPhrases(
					db,
					phrases.map(({ text }) => text),
					id
				);
			}),
			own.then((list) => insideOf(db, word, list.length > 0)),
			context.then((c) => shelfOf(db, word, c))
		]);
	return {
		word,
		version: entry.version,
		updatedAt: entry.updatedAt,
		waiting,
		...around,
		/** Who checked the entry, and who wrote in its definitions. */
		people: { ...around.people, ...writers },
		...related,
		definitions,
		/** The entries that phrases among the definitions have of their own, by the phrase. */
		phraseEntries,
		...inside,
		shelf
	};
}

/** What both pages are given. */
export type EntryPage = Awaited<ReturnType<typeof entryPage>>;
