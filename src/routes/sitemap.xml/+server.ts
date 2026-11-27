import { error } from '@sveltejs/kit';
import { sitemapIndex, sitemapPage } from '#lib/server/feeds.ts';
import { positive } from '#lib/server/params.ts';
import { bindings, edgeCached, origin } from '#lib/server/platform.ts';
import type { RequestHandler } from './$types';

const xml = (body: string) =>
	new Response(body, {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});

// The pages are `?page=n` of this one address, which the shell already keeps out of the
// language prefixes, rather than addresses of their own.
export const GET: RequestHandler = (event) => {
	const param = event.url.searchParams.get('page');
	const page = param === null ? null : positive(param);
	if (param !== null && page === null) error(404);
	const key = `${origin(event)}/sitemap.xml${page === null ? '' : `?page=${page}`}`;
	return edgeCached(event, key, async () => {
		const db = bindings(event).DB;
		if (page === null) return xml(await sitemapIndex(db, origin(event)));
		const body = await sitemapPage(db, origin(event), page);
		if (body === null) error(404);
		return xml(body);
	});
};
