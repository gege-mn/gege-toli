import { changesFeed } from '#lib/server/feeds.ts';
import { bindings, edgeCached, origin } from '#lib/server/platform.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) =>
	edgeCached(event, `${origin(event)}/changes.atom`, async () => {
		const body = await changesFeed(bindings(event).DB, origin(event));
		return new Response(body, {
			headers: {
				'content-type': 'application/atom+xml; charset=utf-8',
				'cache-control': 'public, max-age=300'
			}
		});
	});
