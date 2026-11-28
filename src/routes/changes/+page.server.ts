import { publicPage } from '#lib/server/cache.ts';
import { positive } from '#lib/server/params.ts';
import {
	CHANGE_FILTERS,
	foundation,
	foundingSplit,
	recentChanges,
	reviewsBefore,
	type ChangeFilter
} from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 30;

const isFilter = (value: string | null): value is ChangeFilter =>
	(CHANGE_FILTERS as readonly (string | null)[]).includes(value);

export const load = (async (event) => {
	const asked = event.url.searchParams.get('type');
	const filter: ChangeFilter = isFilter(asked) ? asked : 'all';
	const before = positive(event.url.searchParams.get('before'));
	const db = bindings(event).DB;
	publicPage(event, 30);
	const changes = await recentChanges(db, { filter, before, limit: PAGE_SIZE });
	// The import the dictionary began with closes the list of all changes, or of the entries',
	// on its last page.
	const closing = !changes.next && (filter === 'all' || filter === 'entries');
	const start = closing ? await foundation(db) : null;
	// What it began with: how many of its entries are words, and the reviews they came with,
	// the ones home lists as ruled lately before the site made any.
	const [split, reviews] = start
		? await Promise.all([foundingSplit(db, start), reviewsBefore(db, start)])
		: [null, []];
	return {
		filter,
		before,
		...changes,
		foundation: start && split ? { ...start, ...split } : null,
		reviews
	};
}) satisfies PageServerLoad;
