import type { SessionUser } from '../../session.ts';

const ORIGIN = 'https://toli.gege.mn';

/**
 * What a page's `load` is given in a test: the address, its params, the database as the
 * platform, nobody signed in unless said, and the headers it sets, kept to read back.
 */
export function pageEvent(
	db: D1Database,
	path: string,
	params: Record<string, string> = {},
	user: SessionUser | null = null
) {
	const url = new URL(ORIGIN + path);
	const headers: Record<string, string> = {};
	const event = {
		url,
		params,
		request: new Request(url),
		locals: { user },
		platform: { env: { DB: db, ORIGIN } },
		setHeaders: (more: Record<string, string>) => Object.assign(headers, more),
		route: { id: null },
		parent: () => Promise.resolve({ user })
	};
	return { event: event as never, headers };
}

/** Characters a page never carries as themselves; it writes them as references. */
export const RAW_INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/u;

/** What a thrown SvelteKit `error()` or `redirect()` carries. */
export async function thrown(p: unknown): Promise<{ status: number; location?: string }> {
	try {
		await p;
	} catch (e) {
		return e as { status: number; location?: string };
	}
	throw new Error('it did not throw');
}
