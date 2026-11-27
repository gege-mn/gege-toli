import type { Cookies } from '@sveltejs/kit';
import { isInsecureLocal } from './origin.ts';

type CookieOptions = NonNullable<Parameters<Cookies['set']>[2]>;

export const SESSION_COOKIE = 'toli-session';
export const SESSION_DAYS = 30;
export const CHALLENGE_COOKIE = 'toli-challenge';
export const CHALLENGE_MINUTES = 5;

const DAY = 24 * 60 * 60 * 1000;

function base(origin: string | URL) {
	return {
		path: '/',
		httpOnly: true,
		secure: !isInsecureLocal(origin),
		sameSite: 'lax'
	} satisfies CookieOptions;
}

export function sessionCookieOptions(origin: string | URL): CookieOptions {
	return { ...base(origin), maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export function challengeCookieOptions(origin: string | URL): CookieOptions {
	return { ...base(origin), maxAge: CHALLENGE_MINUTES * 60 };
}

/** When a session opened or renewed at `now` ends, ISO 8601. */
export const sessionExpiresAt = (now: Date) =>
	new Date(now.getTime() + SESSION_DAYS * DAY).toISOString();

/** When a passkey challenge made at `now` stops being accepted, ISO 8601. */
export const challengeExpiresAt = (now: Date) =>
	new Date(now.getTime() + CHALLENGE_MINUTES * 60 * 1000).toISOString();

export function setSessionCookie(cookies: Cookies, token: string, origin: string | URL) {
	cookies.set(SESSION_COOKIE, token, sessionCookieOptions(origin));
}

export function clearSessionCookie(cookies: Cookies, origin: string | URL) {
	cookies.delete(SESSION_COOKIE, base(origin));
}

export function setChallengeCookie(cookies: Cookies, id: string, origin: string | URL) {
	cookies.set(CHALLENGE_COOKIE, id, challengeCookieOptions(origin));
}

export function clearChallengeCookie(cookies: Cookies, origin: string | URL) {
	cookies.delete(CHALLENGE_COOKIE, base(origin));
}
