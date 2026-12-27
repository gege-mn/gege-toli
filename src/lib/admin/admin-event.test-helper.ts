// A request to an admin page as its `load` or an action sees it, for the
// admin pages' tests.

import type { Locale } from '#lib/paraglide/runtime.js';
import { cookieName, SESSION_COOKIE } from '#lib/server/auth/cookies.ts';
import { FakeCookies } from '#lib/server/test/cookies.ts';
import { routeEvent } from '#lib/server/test/route.ts';
import type { SessionUser } from '#lib/session.ts';

const ORIGIN = 'https://toli.gege.mn';

export interface AdminRequest {
	db: D1Database;
	user: SessionUser | null;
	locale?: Locale;
	params?: Record<string, string>;
	/** Posted fields: the request is a form POST. */
	form?: Record<string, string | readonly string[]>;
	/** The session cookie's token, which signs the rollback's plan. */
	session?: string;
	files?: R2Bucket;
}

export function adminEvent(
	path: string,
	{ db, user, locale = 'mn-Mong', params, form, session = 'session-token', files }: AdminRequest
) {
	const event = routeEvent({
		db,
		path,
		locale,
		params,
		form,
		user,
		files,
		origin: ORIGIN,
		cookies: new FakeCookies({ [cookieName(SESSION_COOKIE, ORIGIN)]: session })
	});
	return { event: event as never, headers: event.headersSet };
}
