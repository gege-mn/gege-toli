import { GROUPS, NAME_GROUPS, type Names } from '#lib/names.ts';
import { publicPage } from '#lib/server/cache.ts';
import { nameCounts } from '#lib/server/lists.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	publicPage(event);
	const counts = await nameCounts(bindings(event).DB);
	return {
		groups: GROUPS.map((group) => ({
			group,
			names: NAME_GROUPS[group].flatMap((name: Names) => {
				const count = counts[name];
				return count ? [{ name, count }] : [];
			})
		})).filter(({ names }) => names.length > 0)
	};
};
