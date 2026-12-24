import { publicPage } from '#lib/server/cache.ts';
import { abbreviations } from '#lib/server/lists.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	publicPage(event);
	return { abbreviations: await abbreviations(bindings(event).DB) };
};
