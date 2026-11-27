import { error } from '@sveltejs/kit';
import { sitemapIndex, sitemapPage } from '#lib/server/feeds.ts';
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
	if (param !== null && !/^[1-9]\d{0,5}$/.test(param)) error(404);
	const page = param === null ? null : Number(param);
	const key = `${origin(event)}/sitemap.xml${page === null ? '' : `?page=${page}`}`;
	return edgeCached(event, key, async () => {
		const db = bindings(event).DB;
		if (page === null) return xml(await sitemapIndex(db, origin(event)));
		const body = await sitemapPage(db, origin(event), page);
		if (body === null) error(404);
		return xml(body);
	});
};
