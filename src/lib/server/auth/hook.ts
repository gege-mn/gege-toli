import type { RequestEvent } from '@sveltejs/kit';
import type { SessionUser } from '../../session.ts';
import { bindings } from '../platform.ts';
import { isPasskeyFresh } from '../policy.ts';
import { clearSessionCookie, sessionToken, setSessionCookie } from './cookies.ts';
import { isToken } from './crypto.ts';
import { deleteSession, findSession, parseName, renewSession } from './store.ts';

/** The person a request's session belongs to, if any. */
export async function loadUser(event: RequestEvent): Promise<SessionUser | null> {
	return loadUserAt(event, new Date());
}

export async function loadUserAt(event: RequestEvent, now: Date): Promise<SessionUser | null> {
	let env: Env;
	try {
		env = bindings(event);
		if (!env?.DB) return null;
	} catch {
		// Prerendering has no bindings, and the adapter's stand-in throws when one is read.
		return null;
	}
	const token = sessionToken(event.cookies, env.ORIGIN);
	if (token === undefined) return null;
	if (!isToken(token)) {
		clearSessionCookie(event.cookies, env.ORIGIN);
		return null;
	}
	const session = await findSession(env.DB, token, now);
	// Blocking and deleting an account end their sessions; this covers a row written around them.
	if (!session || session.user.blocked_at || session.user.email === null) {
		if (session) await deleteSession(env.DB, session.id);
		clearSessionCookie(event.cookies, env.ORIGIN);
		return null;
	}
	if (await renewSession(env.DB, session, now)) {
		setSessionCookie(event.cookies, token, env.ORIGIN);
	}
	const { user } = session;
	return {
		id: user.id,
		role: user.role,
		name: parseName(user.name),
		display: user.display,
		ready: user.name !== null && user.terms_at !== null,
		passkeyFresh: isPasskeyFresh(session.passkey_at, now)
	};
}
