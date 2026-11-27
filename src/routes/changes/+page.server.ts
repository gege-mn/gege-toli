import { publicPage } from '#lib/server/cache.ts';
import { positive } from '#lib/server/params.ts';
import { CHANGE_FILTERS, recentChanges, type ChangeFilter } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 30;

const isFilter = (value: string | null): value is ChangeFilter =>
	(CHANGE_FILTERS as readonly (string | null)[]).includes(value);

export const load = (async (event) => {
	const asked = event.url.searchParams.get('type');
	const filter: ChangeFilter = isFilter(asked) ? asked : 'all';
	const before = positive(event.url.searchParams.get('before'));
	publicPage(event, 30);
	return {
		filter,
		before,
		...(await recentChanges(bindings(event).DB, { filter, before, limit: PAGE_SIZE }))
	};
}) satisfies PageServerLoad;
