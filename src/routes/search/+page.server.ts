import { capQuery } from '#lib/search/fold.ts';
import { MAX_OFFSET } from '#lib/search/sql.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { search } from '#lib/server/search.ts';
import type { PageServerLoad } from './$types';

const offsetOf = (text: string | null) => {
	const n = Number(text);
	return Number.isInteger(n) && n > 0 ? Math.min(n, MAX_OFFSET) : 0;
};

export const load: PageServerLoad = async (event) => {
	const q = capQuery((event.url.searchParams.get('q') ?? '').normalize('NFC').trim());
	const offset = offsetOf(event.url.searchParams.get('offset'));
	publicPage(event, 60);
	if (q === '') return { q, results: null };
	return { q, results: await search(bindings(event).DB, q, { offset }) };
};
