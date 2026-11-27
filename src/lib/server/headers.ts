import { isDevelopment } from './auth/origin.ts';

/**
 * What every answer of the site carries, beside the Content-Security-Policy
 * SvelteKit writes for pages (`csp` in vite.config.ts). A header the route set
 * itself is kept: `/auth/verify` sends no referrer at all.
 */
export function securityHeaders(origin: string): Record<string, string> {
	return {
		'x-content-type-options': 'nosniff',
		'x-frame-options': 'DENY',
		'referrer-policy': 'strict-origin-when-cross-origin',
		'permissions-policy':
			'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()',
		// Over plain http on this machine a browser ignores it, and it must not stick to localhost.
		...(isDevelopment(origin) ? {} : { 'strict-transport-security': 'max-age=31536000' })
	};
}

/**
 * The response with the headers it lacks. One from the Cache API, or passed on
 * from a fetch, has headers that cannot be changed, and is copied.
 */
export function withHeaders(response: Response, headers: Record<string, string>): Response {
	const missing = Object.entries(headers).filter(([name]) => !response.headers.has(name));
	if (missing.length === 0) return response;
	try {
		for (const [name, value] of missing) response.headers.set(name, value);
		return response;
	} catch {
		const copy = new Response(response.body, response);
		for (const [name, value] of missing) copy.headers.set(name, value);
		return copy;
	}
}
