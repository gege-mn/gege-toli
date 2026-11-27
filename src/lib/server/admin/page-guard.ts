// The admin pages' guards, until `src/lib/server/guard.ts` lands in main: the
// same names and behaviour, so the swap is an import path. Someone signed out
// goes to sign in, someone without a name or the terms to the account setup,
// someone without a recent passkey check to the account page's check, each in
// the page's own language and brought back afterwards; a role too low is 403.

import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { localeOfPath, localize } from '#lib/shell/locale.ts';
import type { SessionUser } from '#lib/session.ts';
import {
	atLeast,
	can,
	isWrite,
	minRole,
	needsPasskey,
	type Action,
	type Contexts
} from '../policy.ts';

export type GuardEvent = Pick<RequestEvent, 'locals' | 'url'>;

type ContextArg<A extends Action> = A extends keyof Contexts ? [context: Contexts[A]] : [];

/** Where the person is: the address as they see it, without a form action's `?/name`. */
export function hereOf(url: URL): string {
	const params = new URLSearchParams(url.search);
	for (const key of [...params.keys()]) if (key.startsWith('/')) params.delete(key);
	const query = params.toString();
	return url.pathname + (query ? `?${query}` : '');
}

/** A route in the language of `url`, with `redirectTo` set to `next` when there is one. */
export function routeWithNext(url: URL, route: string, next: string | null): string {
	const join = route.includes('?') ? '&' : '?';
	const path = next ? `${route}${join}redirectTo=${encodeURIComponent(next)}` : route;
	return localize(path, localeOfPath(url.pathname));
}

/** The account page, opened to confirm a passkey, then back to `redirectTo`. */
export const PASSKEY_CHECK = '/account?passkey=1';

function sendTo(url: URL, route: string): never {
	redirect(303, routeWithNext(url, route, hereOf(url)));
}

export function signedIn(event: GuardEvent): SessionUser {
	const user = event.locals.user;
	if (!user) sendTo(event.url, '/signin');
	return user;
}

export function ready(event: GuardEvent): SessionUser {
	const user = signedIn(event);
	if (!user.ready) sendTo(event.url, '/account/setup');
	return user;
}

export function freshPasskey(event: GuardEvent): SessionUser {
	const user = signedIn(event);
	if (!user.passkeyFresh) sendTo(event.url, PASSKEY_CHECK);
	return user;
}

/**
 * The person, if they may take `action`: signed in, of the role it needs,
 * ready if it changes something, with a fresh passkey if it is an editor's,
 * and allowed on what it acts on (`context`, as `can` takes it).
 */
export function allowed<A extends Action>(
	event: GuardEvent,
	action: A,
	...context: ContextArg<A>
): SessionUser {
	const user = signedIn(event);
	if (!atLeast(user.role, minRole(action))) error(403, 'Your role cannot do this');
	if (isWrite(action) && !user.ready) sendTo(event.url, '/account/setup');
	if (needsPasskey(action) && !user.passkeyFresh) sendTo(event.url, PASSKEY_CHECK);
	if (!can(user, action, ...context)) error(403, 'This cannot be done here');
	return user;
}

/** The admin pages' own check: an editor or the owner may see them. */
export const admin = (event: GuardEvent) => allowed(event, 'see-admin');

/**
 * An admin action: an editor or the owner, ready, with a fresh passkey. What
 * the action does to whom is checked again by the editorial domain.
 */
export function adminAction(event: GuardEvent): SessionUser {
	const user = admin(event);
	if (!user.ready) sendTo(event.url, '/account/setup');
	if (!user.passkeyFresh) sendTo(event.url, PASSKEY_CHECK);
	return user;
}

/** Where the passkey check sends the person back to this page. */
export const passkeyLink = (url: URL) => routeWithNext(url, PASSKEY_CHECK, hereOf(url));
