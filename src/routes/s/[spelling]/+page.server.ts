import { error, redirect } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { lookupSpelling } from '#lib/server/search.ts';
import { localeOfPath, localize } from '#lib/shell/locale.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const spelling = event.params.spelling.normalize('NFC').trim();
	const { hits, redirect: id } = await lookupSpelling(bindings(event).DB, spelling);
	// Temporary: a spelling that names one entry today may name two tomorrow.
	if (id !== null) redirect(307, localize(`/w/${id}`, localeOfPath(event.url.pathname)));
	if (hits.length === 0) error(404, 'No entry is spelled this way');
	publicPage(event, 60);
	return { spelling, hits };
};
