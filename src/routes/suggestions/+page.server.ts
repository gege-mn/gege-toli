import { isListTab, peopleOf, suggestionsIn, type ListTab } from '#lib/server/editorial/pages.ts';
import { numberQuery } from '#lib/server/editorial/params.ts';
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
	// The page is the same for everyone signed out; the shell shows who is signed in.
	if (!event.locals.user) event.setHeaders({ 'cache-control': 'public, max-age=60' });
	return {
		tab,
		wordId,
		actor,
		before,
		items: list.items,
		next: list.next,
		people: await peopleOf(db, list.items)
	};
};
