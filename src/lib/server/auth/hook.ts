import type { RequestEvent } from '@sveltejs/kit';
import type { SessionUser } from '#lib/session.ts';

/** The person a request's session belongs to, if any. A stand-in until the auth module replaces it. */
export function loadUser(event: RequestEvent): Promise<SessionUser | null> {
	void event;
	return Promise.resolve(null);
}
