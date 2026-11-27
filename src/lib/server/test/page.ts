// What a public page's `load` is given in a test, and what its component is then given.

import type { Locale } from '#lib/paraglide/runtime.js';
import type { SessionUser } from '../../session.ts';
import { routeEvent } from './route.ts';

export interface PageCall {
	db?: D1Database;
	/** Puts the path in this language and makes it the page's. */
	locale?: Locale;
	files?: R2Bucket;
	params?: Record<string, string>;
	user?: SessionUser | null;
}

/**
 * The event for `path` (as bichig has it), nobody signed in unless said, and the headers its
 * load sets, kept to read back.
 */
export function pageEvent(path: string, { db, locale, files, params, user }: PageCall = {}) {
	const event = routeEvent({
		db: db as D1Database,
		path,
		locale,
		files: files ?? fakeFiles(),
		params,
		user,
		origin: 'https://toli.gege.mn'
	});
	return { event: event as never, headers: event.headersSet };
}

/** An R2 bucket that holds only these objects, as text. */
export const fakeFiles = (objects: Record<string, string> = {}) =>
	({
		get: (key: string) =>
			Promise.resolve(key in objects ? { text: () => Promise.resolve(objects[key]) } : null)
	}) as unknown as R2Bucket;

/** What a load returned, as a page's props. */
export const props = (data: unknown) => ({ data }) as never;
