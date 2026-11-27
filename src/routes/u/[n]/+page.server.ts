import { error } from '@sveltejs/kit';
import { positive, publicPage } from '#lib/server/cache.ts';
import { getProfile, reviewedBy, roleHistory, tallyOf, workOf } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 24;

/** A page number from the address: 1 when it is not given, null when it is not one. */
const pageParam = (value: string | null) => (value === null ? 1 : positive(value));

export const load = (async (event) => {
	const id = positive(event.params.n);
	const changesPage = pageParam(event.url.searchParams.get('page'));
	const reviewedPage = pageParam(event.url.searchParams.get('reviewed'));
	if (id === null || changesPage === null || reviewedPage === null) error(404);

	const db = bindings(event).DB;
	const profile = await getProfile(db, id);
	if (!profile) error(404);

	const tally = await tallyOf(db, id);
	const [work, reviewed, roles] = await Promise.all([
		workOf(db, id, { page: changesPage, size: PAGE_SIZE, total: tally.changes }),
		reviewedBy(db, id, { page: reviewedPage, size: PAGE_SIZE, total: tally.reviews }),
		// Someone shown by number is shown by their work alone.
		profile.name ? roleHistory(db, id) : Promise.resolve([])
	]);
	if (changesPage > work.pages || reviewedPage > reviewed.pages) error(404);

	publicPage(event, 300);
	return { profile, tally, work, reviewed, roles };
}) satisfies PageServerLoad;
