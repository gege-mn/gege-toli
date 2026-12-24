import { capQuery } from '#lib/search/fold.ts';
import { MAX_OFFSET } from '#lib/search/sql.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { find, search, type Hit } from '#lib/server/search.ts';
import { setNamed } from '#lib/server/shelf.ts';
import type { WordSet } from '#lib/sets.ts';
import type { PageServerLoad } from './$types';

const offsetOf = (text: string | null) => {
	const n = Number(text);
	return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_OFFSET) : 0;
};

/** How many entries a page of results has. */
const PAGE = 60;
/** How many close words a search that found nothing offers. */
const NEAR = 8;
/** How many letters may come off the end of a query that found nothing. */
const NEAR_TRIES = 4;

/**
 * Words close to a query that found nothing: those that start as it starts, one
 * letter off its end at a time, down to two letters. A slip near the end of a
 * word is the commonest kind.
 */
async function nearWords(
	db: D1Database,
	q: string,
	set: WordSet | null
): Promise<{ q: string; hits: Hit[] } | null> {
	const letters = [...q];
	for (let cut = 1; cut <= NEAR_TRIES && letters.length - cut >= 2; cut++) {
		const shorter = letters.slice(0, -cut).join('').trim();
		const hits = await find(db, shorter, { limit: NEAR, substring: false, rejected: false, set });
		if (hits.length > 0) return { q: shorter, hits };
	}
	return null;
}

export const load: PageServerLoad = async (event) => {
	const q = capQuery((event.url.searchParams.get('q') ?? '').normalize('NFC').trim());
	const offset = offsetOf(event.url.searchParams.get('offset'));
	const set = setNamed(event.url.searchParams.get('in'));
	publicPage(event, 60);
	if (q === '') return { q, set, sets: null, results: null, near: null };
	const db = bindings(event).DB;
	const results = await search(db, q, { offset, limit: PAGE, set });
	const near = results.hits.length === 0 && offset === 0 ? await nearWords(db, q, set) : null;
	return { q, set, sets: results.sets, results, near };
};
