import { error, json } from '@sveltejs/kit';
import { numberQuery, positive } from '#lib/server/params.ts';
import { bindings, edgeCached, origin } from '#lib/server/platform.ts';
import { MAX_SHELF, setNamed, shelfAt, shelfFrom } from '#lib/server/shelf.ts';
import { SUGGEST_CACHE } from '#lib/server/suggest.ts';
import type { RequestHandler } from './$types';

const LIMIT = 40;

export const GET: RequestHandler = async (event) => {
	const query = event.url.searchParams;
	const set = setNamed(query.get('set'));
	if (!set) error(400, 'Bad request');
	const limit = Math.min(numberQuery(event.url, 'limit') ?? LIMIT, MAX_SHELF);
	const from = (['at', 'after', 'before'] as const).find((name) => query.has(name));
	const id = from ? positive(query.get(from)) : null;
	if (from && id === null) error(400, 'Bad request');

	const address = `set=${set}${from ? `&${from}=${id}` : ''}&limit=${limit}`;
	return edgeCached(event, `${origin(event)}/api/shelf?${address}`, async () => {
		const db = bindings(event).DB;
		const shelf =
			from === 'at' && id !== null
				? await shelfAt(db, set, id, limit, limit)
				: await shelfFrom(db, set, id, from === 'before' ? 'before' : 'after', limit);
		if (!shelf) error(404, 'Not found');
		return json(shelf, { headers: { 'cache-control': SUGGEST_CACHE } });
	});
};
