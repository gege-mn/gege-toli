const BASE = 'https://toli.invalid';

// The sign-in pages themselves, in any language: coming back to one of them
// after signing in would only start again.
const SIGN_IN_PAGES = /^(?:\/(?:mn|en))?\/(?:signin|signout|auth)(?:\/|$)/;

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F]/;

// A dot segment, as written or encoded, and an encoded slash or backslash:
// resolving `/.//evil.example` or `/%2e//x` leaves `//evil.example`, which a
// browser reads as another host.
const DOT_SEGMENT = /(?:^|\/)(?:\.|%2e){1,2}(?:\/|\?|#|$)/i;
const ENCODED_SLASH = /%(?:2f|5c)/i;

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
	const path = raw.split(/[?#]/, 1)[0];
	if (DOT_SEGMENT.test(path) || ENCODED_SLASH.test(path)) return null;
	let url: URL;
	try {
		url = new URL(raw, BASE);
	} catch {
		return null;
	}
	if (url.origin !== BASE || SIGN_IN_PAGES.test(url.pathname)) return null;
	if (url.pathname.startsWith('//') || url.pathname.includes('\\')) return null;
	const next = url.pathname + url.search + url.hash;
	// What a browser makes of the answer, read again, must still be this site.
	return new URL(next, BASE).origin === BASE ? next : null;
}
