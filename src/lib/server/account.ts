// What the sign-in and account pages read from their forms, beyond what the
// auth service already reads.

import type { Cookies } from '@sveltejs/kit';
import { parseRoman } from '#lib/bichig/roman.ts';
import { NAME_FIELDS } from './auth/names.ts';
import { cookieBase, cookieName } from './auth/cookies.ts';
import { SIGNIN_MINUTES } from './auth/mail.ts';

/**
 * The name form as `readName` takes it. A bichig part left empty is read from
 * its romanization (`bichig.given.roman`), which ScriptInput posts too, so the
 * form works where JavaScript does not run and its hidden field never fills.
 */
export function nameInput(form: FormData): Record<string, unknown> {
	const input: Record<string, unknown> = {};
	for (const field of NAME_FIELDS) {
		const value = form.get(field);
		input[field] = value;
		if (!field.startsWith('bichig.') || (typeof value === 'string' && value.trim() !== ''))
			continue;
		const roman = form.get(`${field}.roman`);
		if (typeof roman !== 'string' || roman.trim() === '') continue;
		const parsed = parseRoman(roman.trim());
		// What cannot be read as romanization goes on as typed, and is refused as not bichig.
		input[field] = parsed.ok ? parsed.script : roman;
	}
	return input;
}

/** The address a link was just sent to, for the "check your email" page; only for as long as the link works. */
export const SENT_COOKIE = 'toli-sent';

export function setSentCookie(cookies: Cookies, email: string, origin: string) {
	cookies.set(cookieName(SENT_COOKIE, origin), email, {
		...cookieBase(origin),
		maxAge: SIGNIN_MINUTES * 60
	});
}

export const sentTo = (cookies: Pick<Cookies, 'get'>, origin: string) =>
	cookies.get(cookieName(SENT_COOKIE, origin));

/** Signed in, the address need not wait in a cookie for the rest of the link's life. */
export function clearSentCookie(cookies: Cookies, origin: string) {
	cookies.delete(cookieName(SENT_COOKIE, origin), cookieBase(origin));
}
