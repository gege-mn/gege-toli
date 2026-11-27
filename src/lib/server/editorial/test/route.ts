// The editorial pages' loads and actions, called as SvelteKit would call them, against a test
// database with real entries of data/words. For tests only.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isActionFailure, isHttpError, isRedirect } from '@sveltejs/kit';
import type { Locale } from '#lib/paraglide/runtime.js';
import type { SessionUser } from '#lib/session.ts';
import { localize } from '#lib/shell/locale.ts';
import { inLocale } from '#lib/testing/render.ts';
import { seed } from '../../seed.ts';

const root = join(import.meta.dirname, '../../../../..');

/**
 * Adds these entries of the repository, by number, as the seed does: an import event each, so
 * their history reads as it will. The people are the editorial fixtures', not the repository's.
 */
export async function seedReal(db: D1Database, ids: readonly number[]) {
	const wanted = new Set(ids);
	const files = new Map<string, string>();
	const dir = join(root, 'data/words');
	for (const file of readdirSync(dir)) {
		const lines = readFileSync(join(dir, file), 'utf8')
			.split('\n')
			.filter((line) => wanted.has(Number(/^\{"id":(\d+),/.exec(line)?.[1])));
		if (lines.length > 0) files.set(file, lines.join('\n') + '\n');
	}
	const found = [...files.values()].join('').trimEnd().split('\n').length;
	if (found !== wanted.size) throw new Error(`only ${found} of ${wanted.size} entries found`);
	const { statements } = await seed(
		files,
		readFileSync(join(root, 'data/contributors.jsonl'), 'utf8')
	);
	const rows = statements.filter((sql) => !sql.startsWith('INSERT INTO users'));
	await db.batch(rows.map((sql) => db.prepare(sql)));
}

export interface Call {
	db: D1Database;
	/** The address as bichig has it, such as `/suggestions/3`. */
	path: string;
	locale?: Locale;
	params?: Record<string, string>;
	user?: SessionUser | null;
	/** Posts this form; values that are lists post each. */
	form?: Record<string, string | readonly string[]>;
	/** The form action, such as `vote`, put in the address as SvelteKit does. */
	action?: string;
}

export function routeEvent({
	db,
	path,
	locale = 'en',
	params = {},
	user = null,
	form,
	action
}: Call) {
	inLocale(locale);
	const url = new URL('https://toli.gege.mn' + localize(path, locale));
	if (action && action !== 'default') url.search += (url.search ? '&' : '?') + `/${action}`;
	const headers: Record<string, string> = {};
	let request = new Request(url, { method: 'GET' });
	if (form) {
		const body = new FormData();
		for (const [k, v] of Object.entries(form)) {
			for (const one of typeof v === 'string' ? [v] : v) body.append(k, one);
		}
		request = new Request(url, { method: 'POST', body });
	}
	const event = {
		url,
		params,
		request,
		platform: { env: { DB: db } },
		locals: { user },
		setHeaders: (h: Record<string, string>) => Object.assign(headers, h)
	};
	return { event, headers };
}

export type Answer =
	| { kind: 'data'; data: Record<string, unknown>; headers: Record<string, string> }
	| { kind: 'redirect'; status: number; location: string }
	| { kind: 'error'; status: number }
	| { kind: 'fail'; status: number; data: Record<string, unknown> };

type Handler = (event: never) => unknown;

/** What a load or an action answered: its data, a redirect, an error or a refusal. */
export async function answer(handler: Handler, call: Call): Promise<Answer> {
	const { event, headers } = routeEvent(call);
	try {
		const out = await handler(event as never);
		if (isActionFailure(out)) {
			return { kind: 'fail', status: out.status, data: out.data as Record<string, unknown> };
		}
		return { kind: 'data', data: (out ?? {}) as Record<string, unknown>, headers };
	} catch (e) {
		if (isRedirect(e)) return { kind: 'redirect', status: e.status, location: e.location };
		if (isHttpError(e)) return { kind: 'error', status: e.status };
		throw e;
	}
}

export const load = (page: { load: unknown }, call: Call) => answer(page.load as Handler, call);

export const act = (page: { actions: unknown }, name: string, call: Omit<Call, 'action'>) =>
	answer((page.actions as Record<string, Handler>)[name], { ...call, action: name });

/** The data of an answer that must be data. */
export function dataOf<T = Record<string, unknown>>(a: Answer): T {
	if (a.kind !== 'data') throw new Error(`expected data, got ${JSON.stringify(a)}`);
	return a.data as T;
}

/** Characters no page may hold as themselves. */
export const RAW_INVISIBLE = new RegExp('[\\u180A-\\u180F\\u200B-\\u200D\\u202F]');
