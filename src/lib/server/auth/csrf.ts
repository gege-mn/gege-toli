/**
 * Whether a request that changes something came from the site itself.
 * SvelteKit checks the origin of form posts only; the passkey ceremonies post
 * JSON with `fetch`, so their endpoints call this, and take nothing but
 * `application/json`, which a page elsewhere cannot send without CORS asking first.
 */
export function isSameOrigin(request: Request, origin: string): boolean {
	const from = request.headers.get('origin');
	if (from !== null) return from === new URL(origin).origin;
	return request.headers.get('sec-fetch-site') === 'same-origin';
}

export function isJsonFromSite(request: Request, origin: string): boolean {
	const type = request.headers.get('content-type') ?? '';
	return /^application\/json\s*(;|$)/i.test(type) && isSameOrigin(request, origin);
}
