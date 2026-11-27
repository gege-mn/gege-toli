import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { pageParam } from '#lib/server/params.ts';
import { listContributors } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 48;

export const load = (async (event) => {
	const page = pageParam(event.url);
	if (page === null) error(404);
	const list = await listContributors(bindings(event).DB, { page, size: PAGE_SIZE });
	if (page > list.pages) error(404);
	publicPage(event, 300);
	return list;
}) satisfies PageServerLoad;
