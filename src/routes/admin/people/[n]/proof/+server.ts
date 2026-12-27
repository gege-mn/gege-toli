import { error } from '@sveltejs/kit';
import { nameRequestOf, proofKey } from '#lib/server/auth/name-requests.ts';
import { privatePage } from '#lib/server/cache.ts';
import { allowed } from '#lib/server/guard.ts';
import { positive } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import type { RequestHandler } from './$types';

/** The document a person sent with the name they ask for (`?of=` its request), for whoever decides on it. */
export const GET: RequestHandler = async (event) => {
	const me = allowed(event, 'decide');
	const { DB, FILES } = bindings(event);
	const n = positive(event.params.n);
	const request = n === null || n === me.id ? null : await nameRequestOf(DB, n);
	const file =
		request && !request.closedAt && request.id === event.url.searchParams.get('of')
			? await FILES.get(proofKey(request.id))
			: null;
	if (!request || !file) error(404, 'No such file');
	privatePage(event);
	// Its type was read from its bytes; opened in the browser, it leaves no copy in the downloads.
	return new Response(await file.arrayBuffer(), {
		headers: { 'content-type': request.type, 'content-disposition': 'inline' }
	});
};
