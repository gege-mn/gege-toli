import { publicPage } from '#lib/server/cache.ts';
import { aimags, otherPlaces } from '#lib/server/lists.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	publicPage(event);
	const db = bindings(event).DB;
	const [held, others] = await Promise.all([aimags(db), otherPlaces(db)]);
	const above = new Set(held.map(({ entry }) => entry.id));
	return {
		// An aimag's own page lists its soums.
		aimags: held.map(({ entry, inside }) => ({ entry, count: inside.length })),
		// Of the capitals, those that do not stand with the aimags.
		others: others
			.map(({ kind, entries }) => ({
				kind,
				entries: kind === 'capital' ? entries.filter(({ id }) => !above.has(id)) : entries
			}))
			.filter(({ entries }) => entries.length > 0)
	};
};
