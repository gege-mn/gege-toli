export const TOKEN_BYTES = 32;

export function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const b of bytes) binary += String.fromCharCode(b);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
	if (!/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) {
		throw new Error('not base64url');
	}
	const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
	const out = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
	return out;
}

/** A fresh secret for a cookie or a sign-in link: 32 random bytes, base64url (43 characters). */
export function randomToken(): string {
	return toBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)));
}

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Whether text has the shape `randomToken` makes, before it is hashed and looked up. */
export const isToken = (text: unknown): text is string =>
	typeof text === 'string' && TOKEN.test(text);

export async function sha256Hex(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Compares two secrets in time that depends only on their lengths. */
export function safeEqual(a: string, b: string): boolean {
	const x = new TextEncoder().encode(a);
	const y = new TextEncoder().encode(b);
	let diff = x.length ^ y.length;
	for (let i = 0; i < x.length; i++) diff |= x[i] ^ (y[i % (y.length || 1)] ?? 0);
	return diff === 0;
}
