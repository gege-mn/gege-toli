import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { foundation } from '#lib/server/history.ts';
import { pageParam } from '#lib/server/params.ts';
import { listContributors } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 48;

export const load = (async (event) => {
	const page = pageParam(event.url);
	if (page === null) error(404);
	const db = bindings(event).DB;
	const [list, start] = await Promise.all([
		listContributors(db, { page, size: PAGE_SIZE }),
		foundation(db)
	]);
	if (page > list.pages) error(404);
	publicPage(event, 300);
	return {
		...list,
		// Who brought in the entries the dictionary began with, and how many.
		imported: start ? { by: start.actor.id, count: start.count } : null
	};
}) satisfies PageServerLoad;
