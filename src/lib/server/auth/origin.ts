const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** The site runs on this machine (`pnpm run dev`, tests), not on toli.gege.mn. */
export function isLocalOrigin(origin: string | URL): boolean {
	const url = new URL(origin);
	return LOCAL_HOSTS.has(url.hostname) || url.hostname.endsWith('.localhost');
}

/** Plain http on this machine: the one place a cookie may go without `Secure`. */
export function isInsecureLocal(origin: string | URL): boolean {
	return new URL(origin).protocol === 'http:' && isLocalOrigin(origin);
}
