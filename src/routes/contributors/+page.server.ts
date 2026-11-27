import { error } from '@sveltejs/kit';
import { positive, publicPage } from '#lib/server/cache.ts';
import { listContributors } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 48;

export const load = (async (event) => {
	const asked = event.url.searchParams.get('page');
	const page = asked === null ? 1 : positive(asked);
	if (page === null) error(404);
	const list = await listContributors(bindings(event).DB, { page, size: PAGE_SIZE });
	if (page > list.pages) error(404);
	publicPage(event, 300);
	return list;
}) satisfies PageServerLoad;
