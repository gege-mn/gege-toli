const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export const isLocalHost = (hostname: string) =>
	LOCAL_HOSTS.has(hostname) || hostname.endsWith('.localhost');

/**
 * Development: `ORIGIN` is plain http on this machine, as `.dev.vars` sets it
 * for `pnpm run dev` and `pnpm run preview`. Then Turnstile takes its test
 * keys, sign-in links are printed instead of mailed, and cookies go without
 * `Secure` and without the `__Host-` prefix. A deployed site is never this:
 * `wrangler.jsonc` gives it https, and `hooks.server.ts` refuses every request
 * whose host is not `ORIGIN`'s, so a site deployed with a local `ORIGIN`
 * would answer nothing rather than run as development.
 */
export function isDevelopment(origin: string | URL): boolean {
	const url = new URL(origin);
	return url.protocol === 'http:' && isLocalHost(url.hostname);
}

/** Whether a request was made to the site's own host: the hook refuses the rest. */
export const isSiteHost = (url: URL, origin: string | URL) => url.host === new URL(origin).host;
