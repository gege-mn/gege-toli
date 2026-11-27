// Calling a page's `load` and actions, or an endpoint, as SvelteKit would for
// one request, and reading what they answered. For tests only.

import { isActionFailure, isRedirect, type RequestEvent } from '@sveltejs/kit';
import type { SessionUser } from '../../session.ts';
import { verifySignIn } from '../auth/service.ts';
import { createLoginToken } from '../auth/store.ts';
import { loadUserAt } from '../auth/hook.ts';
import { FakeCookies } from './cookies.ts';

export const ORIGIN = 'http://localhost:5173';

export interface Call {
	db: D1Database;
	/** The address as the browser asked for it, with its language prefix. */
	path: string;
	form?: Record<string, string>;
	json?: unknown;
	headers?: Record<string, string>;
	cookies?: FakeCookies;
	user?: SessionUser | null;
	origin?: string;
}

export type RouteEvent = RequestEvent & {
	headersSet: Record<string, string>;
	cookies: FakeCookies;
};

export function routeEvent(call: Call): RouteEvent {
	const origin = call.origin ?? ORIGIN;
	const url = new URL(call.path, origin);
	const method = call.form || call.json !== undefined ? 'POST' : 'GET';
	const headers = new Headers(call.headers);
	let body: BodyInit | undefined;
	if (call.form) body = new URLSearchParams(call.form);
	else if (call.json !== undefined) {
		body = JSON.stringify(call.json);
		if (!headers.has('content-type')) headers.set('content-type', 'application/json');
	}
	const headersSet: Record<string, string> = {};
	return {
		url,
		request: new Request(url, { method, headers, body }),
		cookies: call.cookies ?? new FakeCookies(),
		locals: { user: call.user ?? null },
		platform: { env: { DB: call.db, ORIGIN: origin } },
		params: {},
		route: { id: null },
		getClientAddress: () => '203.0.113.7',
		setHeaders: (h: Record<string, string>) => Object.assign(headersSet, h),
		headersSet
	} as unknown as RouteEvent;
}

/** What an answer carried, typed as the test expects it. */
export const dataOf = <T>(a: Answer): T => (a as { data?: unknown }).data as T;

export type Answer =
	| { kind: 'redirect'; status: number; location: string }
	| { kind: 'fail'; status: number; data: Record<string, unknown> }
	| { kind: 'data'; data: Record<string, unknown> };

/** Runs a load or an action, turning SvelteKit's thrown redirect and returned failure into values. */
export async function answer(run: () => unknown): Promise<Answer> {
	try {
		const result: unknown = await run();
		if (isActionFailure(result)) {
			return {
				kind: 'fail',
				status: result.status,
				data: result.data ?? {}
			};
		}
		return { kind: 'data', data: (result ?? {}) as Record<string, unknown> };
	} catch (e) {
		if (isRedirect(e)) return { kind: 'redirect', status: e.status, location: e.location };
		throw e;
	}
}

/** Signs an address in, with its session cookie, as the person it belongs to now is. */
export async function signedInAs(db: D1Database, email: string) {
	const cookies = new FakeCookies();
	const { token } = await createLoginToken(db, email);
	const result = await verifySignIn(db, { ORIGIN }, cookies, token);
	if (!result.ok) throw new Error('could not sign in');
	return { cookies, id: result.userId, user: () => reload(db, cookies) };
}

/** The person as the hook reads them from the session, for the next request. */
export async function reload(db: D1Database, cookies: FakeCookies): Promise<SessionUser> {
	const user = await loadUserAt(routeEvent({ db, path: '/', cookies }), new Date());
	if (!user) throw new Error('not signed in');
	return user;
}
