// A request to an admin page as its `load` or an action sees it, for the
// admin pages' tests.

import type { Locale } from '#lib/paraglide/runtime.js';
import type { SessionUser } from '#lib/session.ts';
import { localize } from '#lib/shell/locale.ts';
import { inLocale } from '#lib/testing/render.ts';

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
	{ db, user, locale = 'mn-Mong', params = {}, form, session = 'session-token' }: AdminRequest
) {
	inLocale(locale);
	const url = new URL('https://toli.gege.mn' + localize(path, locale));
	const headers: Record<string, string> = {};
	const body = new URLSearchParams(form ?? {});
	const event = {
		url,
		params,
		platform: { env: { DB: db, ORIGIN: 'https://toli.gege.mn' } },
		locals: { user },
		cookies: { get: (name: string) => (name === '__Host-toli-session' ? session : undefined) },
		request: new Request(url, form ? { method: 'POST', body } : {}),
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	};
	return { event: event as never, headers };
}

/** What a load or an action threw or returned: a redirect, an HTTP error, or a value. */
export async function outcome<T>(
	run: () => Promise<T> | T
): Promise<
	{ redirect: string } | { status: number } | { failure: number; data: unknown } | { value: T }
> {
	try {
		const value = await run();
		if (value && typeof value === 'object' && 'status' in value && 'data' in value) {
			return {
				failure: (value as { status: number }).status,
				data: (value as { data: unknown }).data
			};
		}
		return { value };
	} catch (e) {
		const thrown = e as { status?: number; location?: string; body?: unknown };
		if (typeof thrown.location === 'string') return { redirect: thrown.location };
		if (typeof thrown.status === 'number' && thrown.body !== undefined) {
			return { status: thrown.status };
		}
		throw e;
	}
}

/** Characters no page may hold as themselves. */
export const RAW_INVISIBLE = /[\u180A-\u180F\u200B-\u200D\u202F]/;
