import type { Cookies } from '@sveltejs/kit';
import { isDevelopment } from './origin.ts';

type CookieOptions = NonNullable<Parameters<Cookies['set']>[2]>;

/** The cookies' names in development; deployed, each takes the `__Host-` prefix (`cookieName`). */
export const SESSION_COOKIE = 'toli-session';
export const SESSION_DAYS = 30;
export const CHALLENGE_COOKIE = 'toli-challenge';
export const CHALLENGE_MINUTES = 5;

const DAY = 24 * 60 * 60 * 1000;

/**
 * A cookie's name: `__Host-` and the name on the deployed site, so that the
 * browser keeps it only if it is `Secure`, for `/`, and without a `Domain`, and
 * no other host under gege.mn can set or shadow it. Over plain http in
 * development the browser would drop a `__Host-` cookie, so it goes as named.
 */
export const cookieName = (name: string, origin: string | URL) =>
	isDevelopment(origin) ? name : `__Host-${name}`;

/** What every cookie of the site is set with: `Secure` but in development, `/`, never a `Domain`. */
export function cookieBase(origin: string | URL) {
	return {
		path: '/',
		httpOnly: true,
		secure: !isDevelopment(origin),
		sameSite: 'lax'
	} satisfies CookieOptions;
}

export function sessionCookieOptions(origin: string | URL): CookieOptions {
	return { ...cookieBase(origin), maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export function challengeCookieOptions(origin: string | URL): CookieOptions {
	return { ...cookieBase(origin), maxAge: CHALLENGE_MINUTES * 60 };
}

/** When a session opened or renewed at `now` ends, ISO 8601. */
export const sessionExpiresAt = (now: Date) =>
	new Date(now.getTime() + SESSION_DAYS * DAY).toISOString();

/** When a passkey challenge made at `now` stops being accepted, ISO 8601. */
export const challengeExpiresAt = (now: Date) =>
	new Date(now.getTime() + CHALLENGE_MINUTES * 60 * 1000).toISOString();

/** The session cookie's token, as the browser sent it. */
export const sessionToken = (cookies: Pick<Cookies, 'get'>, origin: string | URL) =>
	cookies.get(cookieName(SESSION_COOKIE, origin));

export function setSessionCookie(cookies: Cookies, token: string, origin: string | URL) {
	cookies.set(cookieName(SESSION_COOKIE, origin), token, sessionCookieOptions(origin));
}

export function clearSessionCookie(cookies: Cookies, origin: string | URL) {
	cookies.delete(cookieName(SESSION_COOKIE, origin), cookieBase(origin));
}

export const challengeId = (cookies: Pick<Cookies, 'get'>, origin: string | URL) =>
	cookies.get(cookieName(CHALLENGE_COOKIE, origin));

export function setChallengeCookie(cookies: Cookies, id: string, origin: string | URL) {
	cookies.set(cookieName(CHALLENGE_COOKIE, origin), id, challengeCookieOptions(origin));
}

export function clearChallengeCookie(cookies: Cookies, origin: string | URL) {
	cookies.delete(cookieName(CHALLENGE_COOKIE, origin), cookieBase(origin));
}
