import { dayOf } from '#lib/day.ts';
import { publicPage } from '#lib/server/cache.ts';
import { definitionsOf } from '#lib/server/definitions.ts';
import { partCounts } from '#lib/server/lists.ts';
import { bindings } from '#lib/server/platform.ts';
import { shelfAround, SIDE } from '#lib/server/shelf.ts';
import { wordOfDay } from '#lib/server/today.ts';
import type { PageServerLoad } from './$types';

/** The word of the day, defined, and its place on the shelf. */
async function wordOfToday(db: D1Database) {
	const word = await wordOfDay(db, dayOf(new Date()));
	if (!word) return null;
	const [definitions, shelf] = await Promise.all([
		definitionsOf(db, word.id),
		shelfAround(db, word, SIDE, SIDE)
	]);
	return { word, definitions, shelf };
}

export const load: PageServerLoad = async (event) => {
	const db = bindings(event).DB;
	const [today, counts] = await Promise.all([wordOfToday(db), partCounts(db)]);
	publicPage(event, 60);
	return { today, ...counts };
};
