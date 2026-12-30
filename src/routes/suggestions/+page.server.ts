import { getEntry } from '#lib/server/entries.ts';
import { changesIn } from '#lib/server/editorial/changes.ts';
import {
	definedIn,
	isListTab,
	peopleOf,
	suggestionsIn,
	type ListTab
} from '#lib/server/editorial/pages.ts';
import { people } from '#lib/server/people.ts';
import { numberQuery } from '#lib/server/params.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 30;

export const load: PageServerLoad = async (event) => {
	const { url } = event;
	const raw = url.searchParams.get('tab');
	const tab: ListTab = isListTab(raw) ? raw : 'open';
	const wordId = numberQuery(url, 'entry');
	const actor = numberQuery(url, 'person');
	const before = numberQuery(url, 'before');
	const db = bindings(event).DB;
	const list = await suggestionsIn(
		db,
		tab,
		{ ...(wordId !== null ? { wordId } : {}), ...(actor !== null ? { actor } : {}) },
		{ before, limit: PAGE_SIZE }
	);
	// A filter is named by its word or its person, not by the number in the address.
	const [entry, found, changes, defined] = await Promise.all([
		wordId !== null ? getEntry(db, wordId) : null,
		peopleOf(db, list.items),
		changesIn(db, list.items),
		definedIn(db, list.items)
	]);
	const all =
		actor !== null && !(actor in found) ? { ...found, ...(await people(db, [actor])) } : found;
	publicPage(event);
	return {
		filterWord: entry && {
			bichig: entry.word.bichig,
			cyrillic: entry.word.cyrillic[0] ?? ''
		},
		tab,
		wordId,
		actor,
		before,
		items: list.items,
		changes,
		/** The words the suggested meanings are of, by number. */
		defined,
		next: list.next,
		people: all
	};
};
