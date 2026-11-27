import { env as workerEnv, waitUntil } from 'cloudflare:workers';

interface WithPlatform {
	platform?: Readonly<App.Platform>;
}

// The Cloudflare adapter of SvelteKit 3 gives requests no `platform`: the
// bindings come from `cloudflare:workers` (in development, a stub over the
// platform proxy). A test passes its own `platform`, which is taken first.
export const bindings = (event: WithPlatform): Env => event.platform?.env ?? workerEnv;

/** The site's address without a trailing slash, from `ORIGIN`. */
export const origin = (event: WithPlatform) => bindings(event).ORIGIN.replace(/\/+$/, '');

const later = (event: WithPlatform, promise: Promise<unknown>) => {
	const ctx = event.platform?.ctx;
	if (ctx) ctx.waitUntil(promise);
	else waitUntil(promise);
};

/**
 * A response kept in the data centre's cache under `key` for as long as its Cache-Control
 * says. A Worker's responses are not cached by Cloudflare unless it puts them there itself.
 * Without a cache (in tests), or for an error, the response is made every time.
 */
export async function edgeCached(
	event: WithPlatform,
	key: string,
	make: () => Promise<Response>
): Promise<Response> {
	const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
	if (!cache) return make();
	const request = new Request(key, { method: 'GET' });
	const hit = await cache.match(request);
	if (hit) return hit;
	const response = await make();
	if (response.status === 200) later(event, cache.put(request, response.clone()));
	return response;
}

interface PageEvent {
	locals: App.Locals;
	setHeaders: (headers: Record<string, string>) => void;
}

/**
 * Lets the browser keep a public page for `seconds`, for visitors who are not
 * signed in: a signed-in page carries the person's menu. `vary: cookie`, so
 * that signing in, or choosing a language, is never answered from that copy.
 */
export function cachePublic(event: PageEvent, seconds: number): void {
	if (event.locals.user) return;
	event.setHeaders({ 'cache-control': `public, max-age=${seconds}`, vary: 'cookie' });
}
