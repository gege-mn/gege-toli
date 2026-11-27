import { json } from '@sveltejs/kit';
import { capQuery } from '#lib/search/fold.ts';
import { bindings, edgeCached, origin } from '#lib/server/platform.ts';
import { SUGGEST_CACHE, suggestions } from '#lib/server/suggest.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async (event) => {
	// Folding ignores case, so one cached answer serves every way of typing the query.
	const q = capQuery((event.url.searchParams.get('q') ?? '').normalize('NFC').toLowerCase().trim());
	return edgeCached(event, `${origin(event)}/api/suggest?q=${encodeURIComponent(q)}`, async () =>
		json(
			{ items: q === '' ? [] : await suggestions(bindings(event).DB, q) },
			{ headers: { 'cache-control': SUGGEST_CACHE } }
		)
	);
};
