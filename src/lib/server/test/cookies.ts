import type { Cookies, RequestEvent } from '@sveltejs/kit';

type Options = Parameters<Cookies['set']>[2];

/** SvelteKit's cookies for one request, kept in a map, with every set and delete recorded. */
export class FakeCookies implements Cookies {
	jar = new Map<string, string>();
	sets: { name: string; value: string; options: Options }[] = [];
	deletes: string[] = [];

	constructor(initial: Record<string, string> = {}) {
		for (const [k, v] of Object.entries(initial)) this.jar.set(k, v);
	}
	get(name: string) {
		return this.jar.get(name);
	}
	getAll() {
		return [...this.jar].map(([name, value]) => ({ name, value }));
	}
	set(name: string, value: string, options: Options) {
		this.jar.set(name, value);
		this.sets.push({ name, value, options });
	}
	delete(name: string) {
		this.jar.delete(name);
		this.deletes.push(name);
	}
	serialize(name: string, value: string) {
		return `${name}=${value}`;
	}
	parse: Cookies['parse'] = () => {
		throw new Error('not in the fake');
	};
}

/** Just enough of a RequestEvent for `loadUser`. */
export function fakeEvent(
	db: D1Database,
	cookies: FakeCookies,
	origin = 'http://localhost:5173'
): RequestEvent {
	return {
		cookies,
		platform: { env: { DB: db, ORIGIN: origin } },
		url: new URL('/', origin),
		request: new Request(origin)
	} as unknown as RequestEvent;
}
