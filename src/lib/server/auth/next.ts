const BASE = 'https://toli.invalid';

// The sign-in pages themselves, in any language: coming back to one of them
// after signing in would only start again.
const SIGN_IN_PAGES = /^(?:\/(?:mn|en))?\/(?:signin|signout|auth)(?:\/|$)/;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F]/;

/**
 * Where to go back to after signing in, from a `redirectTo` that anyone can
 * write into an address: a path on this site, from its root, or null. Never
 * another site, whatever the browser would make of `//host`, `/\host` or a
 * scheme.
 */
export function safeNext(raw: unknown): string | null {
	if (typeof raw !== 'string' || raw.length === 0 || raw.length > 1024) return null;
	if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || CONTROL.test(raw)) {
		return null;
	}
	let url: URL;
	try {
		url = new URL(raw, BASE);
	} catch {
		return null;
	}
	if (url.origin !== BASE || SIGN_IN_PAGES.test(url.pathname)) return null;
	return url.pathname + url.search + url.hash;
}
