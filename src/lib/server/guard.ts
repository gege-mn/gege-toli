// What a page asks of the person before it shows or does anything, in one
// call at the top of its `load` or action. Each returns the signed-in person
// or answers for the page: someone signed out goes to sign in, someone without
// a name or the terms to the account setup, an editor without a recent passkey
// check to the account page's check (`/account?passkey=1`), each in the page's
// own language and brought back here afterwards. Someone whose role is too low
// gets a 403.
//
//   const user = signedIn(event);                // signed in
//   const user = ready(event);                   // and has a name and the terms
//   const user = allowed(event, 'suggest');      // may do this, all of it checked
//   const user = allowed(event, 'second', { first: editorId });
//   const user = freshPasskey(event);            // has checked a passkey lately

import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { localizeAt } from '#lib/shell/locale.ts';
import { atLeast, type SessionUser } from '#lib/session.ts';
import { safeNext } from './auth/next.ts';
import { can, isWrite, minRole, needsPasskey, type Action, type Contexts } from './policy.ts';

export { safeNext };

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
	return localizeAt(url, path);
}

/** Where `redirectTo` in the address says to go next, if it is a safe place. */
export const nextOf = (url: URL): string | null => safeNext(url.searchParams.get('redirectTo'));

/** Where to go once done: `redirectTo` if it is safe, or a route in the page's language. */
export const nextOr = (url: URL, next: unknown, route = '/') =>
	safeNext(next) ?? localizeAt(url, route);

/** The account page, opened to confirm a passkey, then back to `redirectTo`. */
export const PASSKEY_CHECK = '/account?passkey=1';

/** A route in the language of `url`, which leads back to where the person is now. */
export const andBack = (url: URL, route: string) => routeWithNext(url, route, hereOf(url));

function sendTo(url: URL, route: string): never {
	redirect(303, andBack(url, route));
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
