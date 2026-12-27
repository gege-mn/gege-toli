import { capQuery } from '#lib/search/fold.ts';
import { MAX_OFFSET } from '#lib/search/sql.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { nearWords, search } from '#lib/server/search.ts';
import { setNamed } from '#lib/server/shelf.ts';
import type { PageServerLoad } from './$types';

const offsetOf = (text: string | null) => {
	const n = Number(text);
	return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_OFFSET) : 0;
};

/** How many entries a page of results has. */
const PAGE = 60;
/** How many close words a search that found nothing offers. */
const NEAR = 8;

export const load: PageServerLoad = async (event) => {
	const q = capQuery((event.url.searchParams.get('q') ?? '').normalize('NFC').trim());
	const offset = offsetOf(event.url.searchParams.get('offset'));
	const set = setNamed(event.url.searchParams.get('in'));
	publicPage(event, 60);
	if (q === '') return { q, set, sets: null, results: null, near: null };
	const db = bindings(event).DB;
	const results = await search(db, q, { offset, limit: PAGE, set });
	const near =
		results.hits.length === 0 && offset === 0 ? await nearWords(db, q, { limit: NEAR, set }) : null;
	return { q, set, sets: results.sets, results, near };
};
