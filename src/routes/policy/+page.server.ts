import { publicPage } from '#lib/server/cache.ts';
import { loadText } from '#lib/server/texts.ts';
import type { PageServerLoad } from './$types';

export const load = ((event) => {
	publicPage(event, 3600);
	return { text: loadText('policy', event.url.pathname) };
}) satisfies PageServerLoad;
