import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { LISTED_KINDS, wordsOfKind } from '#lib/server/lists.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const kind = LISTED_KINDS.find((k) => k === event.params.kind);
	if (!kind) error(404);
	const page = await wordsOfKind(bindings(event).DB, kind, event.url.searchParams.get('letter'));
	if (!page) error(404);
	publicPage(event);
	return { kind, asked: event.url.searchParams.has('letter'), ...page };
};
