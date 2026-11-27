import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { positive } from '#lib/server/params.ts';
import { logEvent } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	const n = positive(event.params.n);
	if (n === null) error(404);
	const found = await logEvent(bindings(event).DB, n);
	if (!found) error(404);
	publicPage(event, 300);
	return found;
}) satisfies PageServerLoad;
