import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { foundation } from '#lib/server/history.ts';
import { pageParam, positive } from '#lib/server/params.ts';
import {
	getProfile,
	reviewDays,
	reviewedBy,
	roleHistory,
	tallyOf,
	workOf
} from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 24;

export const load = (async (event) => {
	const id = positive(event.params.n);
	const changesPage = pageParam(event.url);
	const reviewedPage = pageParam(event.url, 'reviewed');
	if (id === null || changesPage === null || reviewedPage === null) error(404);

	const db = bindings(event).DB;
	const profile = await getProfile(db, id);
	if (!profile) error(404);

	const tally = await tallyOf(db, id);
	const [work, reviewed, roles, days, start] = await Promise.all([
		workOf(db, id, { page: changesPage, size: PAGE_SIZE, total: tally.changes }),
		reviewedBy(db, id, { page: reviewedPage, size: PAGE_SIZE, total: tally.reviews }),
		// Someone shown by number is shown by their work alone.
		profile.name ? roleHistory(db, id) : Promise.resolve([]),
		tally.reviews > 0 ? reviewDays(db, id) : Promise.resolve([]),
		foundation(db)
	]);
	if (changesPage > work.pages || reviewedPage > reviewed.pages) error(404);

	publicPage(event, 300);
	return {
		profile,
		tally,
		work,
		reviewed,
		roles,
		days,
		// The import the dictionary began with, when it was theirs.
		imported: start && start.actor.id === id ? { count: start.count, at: start.at } : null
	};
}) satisfies PageServerLoad;
