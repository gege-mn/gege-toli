import { robots } from '#lib/server/feeds.ts';
import { origin } from '#lib/server/platform.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (event) =>
	new Response(robots(origin(event)), {
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'public, max-age=86400'
		}
	});
