// A request to an admin page as its `load` or an action sees it, for the
// admin pages' tests.

import type { Locale } from '#lib/paraglide/runtime.js';
import { SESSION_COOKIE } from '#lib/server/auth/cookies.ts';
import { FakeCookies } from '#lib/server/test/cookies.ts';
import { routeEvent } from '#lib/server/test/route.ts';
import type { SessionUser } from '#lib/session.ts';

export interface AdminRequest {
	db: D1Database;
	user: SessionUser | null;
	locale?: Locale;
	params?: Record<string, string>;
	/** Posted fields: the request is a form POST. */
	form?: Record<string, string>;
	/** The session cookie's token, which signs the rollback's plan. */
	session?: string;
}

export function adminEvent(
	path: string,
	{ db, user, locale = 'mn-Mong', params, form, session = 'session-token' }: AdminRequest
) {
	const event = routeEvent({
		db,
		path,
		locale,
		params,
		form,
		user,
		origin: 'https://toli.gege.mn',
		cookies: new FakeCookies({ [SESSION_COOKIE]: session })
	});
	return { event: event as never, headers: event.headersSet };
}
