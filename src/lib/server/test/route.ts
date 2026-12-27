// Calling a page's `load` and actions, or an endpoint, as SvelteKit would for
// one request, and reading what they answered. For tests only.

import { isActionFailure, isHttpError, isRedirect, type RequestEvent } from '@sveltejs/kit';
import type { Locale } from '#lib/paraglide/runtime.js';
import { localize } from '#lib/shell/locale.ts';
import { inLocale } from '#lib/testing/render.ts';
import type { SessionUser } from '../../session.ts';
import { verifySignIn } from '../auth/service.ts';
import { createLoginToken } from '../auth/store.ts';
import { loadUserAt } from '../auth/hook.ts';
import { FakeCookies } from './cookies.ts';

export const ORIGIN = 'http://localhost:5173';

export interface Call {
	db: D1Database;
	/** The address as the browser asked for it; with `locale`, the route as bichig has it. */
	path: string;
	/** Puts `path` in this language and makes it the page's. */
	locale?: Locale;
	params?: Record<string, string>;
	/** Posts this form; a list posts each of its values. With a file it goes as a browser sends one. */
	form?: Record<string, string | File | readonly string[]>;
	/** The form action, such as `vote`, put in the address as SvelteKit does. */
	action?: string;
	json?: unknown;
	headers?: Record<string, string>;
	cookies?: FakeCookies;
	user?: SessionUser | null;
	origin?: string;
	files?: R2Bucket;
}

export type RouteEvent = RequestEvent & {
	headersSet: Record<string, string>;
	cookies: FakeCookies;
};

export function routeEvent(call: Call): RouteEvent {
	const origin = call.origin ?? ORIGIN;
	if (call.locale) inLocale(call.locale);
	const url = new URL(call.locale ? localize(call.path, call.locale) : call.path, origin);
	if (call.action && call.action !== 'default') {
		url.search += (url.search ? '&' : '?') + `/${call.action}`;
	}
	const method = call.form || call.json !== undefined ? 'POST' : 'GET';
	const headers = new Headers(call.headers);
	let body: BodyInit | undefined;
	if (call.form) {
		const filed = Object.values(call.form).some((v) => v instanceof File);
		const form = filed ? new FormData() : new URLSearchParams();
		for (const [k, v] of Object.entries(call.form)) {
			if (v instanceof File) (form as FormData).append(k, v);
			else for (const one of typeof v === 'string' ? [v] : v) form.append(k, one);
		}
		body = form;
	} else if (call.json !== undefined) {
		body = JSON.stringify(call.json);
		if (!headers.has('content-type')) headers.set('content-type', 'application/json');
	}
	const headersSet: Record<string, string> = {};
	const user = call.user ?? null;
	return {
		url,
		request: new Request(url, { method, headers, body }),
		cookies: call.cookies ?? new FakeCookies(),
		locals: { user },
		platform: { env: { DB: call.db, ORIGIN: origin, FILES: call.files } },
		params: call.params ?? {},
		route: { id: null },
		parent: () => Promise.resolve({ user }),
		getClientAddress: () => '203.0.113.7',
		setHeaders: (h: Record<string, string>) => Object.assign(headersSet, h),
		headersSet
	} as unknown as RouteEvent;
}

/** The data a load returned or a failure carried, typed as the test expects it. */
export function dataOf<T = Record<string, unknown>>(a: Answer): T {
	if (a.kind !== 'data' && a.kind !== 'fail') throw new Error(`no data in ${JSON.stringify(a)}`);
	return a.data as T;
}

export type Answer =
	| { kind: 'redirect'; status: number; location: string }
	| { kind: 'error'; status: number }
	| { kind: 'fail'; status: number; data: Record<string, unknown> }
	| { kind: 'data'; data: Record<string, unknown> };

/**
 * Runs a load or an action, turning SvelteKit's thrown redirect and error and its returned
 * failure into values.
 */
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
		if (isHttpError(e)) return { kind: 'error', status: e.status };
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
