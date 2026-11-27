// A request as a page's `load` sees it, for the tests of the info pages.

import type { Locale } from '#lib/paraglide/runtime.js';
import { localize } from '#lib/shell/locale.ts';
import { inLocale } from '#lib/testing/render.ts';

/** An R2 bucket that holds only these objects, as text. */
export const fakeFiles = (objects: Record<string, string> = {}) =>
	({
		get: (key: string) =>
			Promise.resolve(key in objects ? { text: () => Promise.resolve(objects[key]) } : null)
	}) as unknown as R2Bucket;

export function pageEvent(
	locale: Locale,
	path: string,
	{
		db,
		files = fakeFiles(),
		params = {}
	}: { db?: D1Database; files?: R2Bucket; params?: Record<string, string> } = {}
) {
	inLocale(locale);
	const headers: Record<string, string> = {};
	const event = {
		url: new URL('https://toli.gege.mn' + localize(path, locale)),
		params,
		platform: { env: { DB: db, FILES: files } },
		locals: { user: null },
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	};
	return { event: event as never, headers };
}

/** Characters no page may hold as themselves. */
export const RAW_INVISIBLE = /[\u180A-\u180F\u200B-\u200D\u202F]/;

/** What a load returned, as a page's props. */
export const props = (data: unknown) => ({ data }) as never;
