import { isLocalOrigin } from './origin.ts';

const VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Cloudflare's published test keys: the widget always passes, and siteverify
// accepts any token it gives (https://developers.cloudflare.com/turnstile/troubleshooting/testing/).
export const TEST_SITE_KEY = '1x00000000000000000000AA';
export const TEST_SECRET = '1x0000000000000000000000000000000AA';

export const TURNSTILE_TIMEOUT_MS = 8000;

export interface TurnstileEnv {
	ORIGIN: string;
	TURNSTILE_SITE_KEY?: string;
	TURNSTILE_SECRET?: string;
}

/** The key the sign-in form's widget uses: the test key on this machine, so the real one need not list localhost. */
export function turnstileSiteKey(env: TurnstileEnv): string {
	return isLocalOrigin(env.ORIGIN) ? TEST_SITE_KEY : (env.TURNSTILE_SITE_KEY ?? '');
}

/**
 * Asks Cloudflare whether a widget's token is good: solved just now, once, on
 * this site. In production anything short of a clear yes is a no, including a
 * missing secret, a timeout or an outage.
 */
export async function verifyTurnstile(
	env: TurnstileEnv,
	token: unknown,
	ip: string | null,
	fetchFn: typeof fetch = fetch
): Promise<boolean> {
	if (typeof token !== 'string' || !token || token.length > 2048) return false;
	const local = isLocalOrigin(env.ORIGIN);
	const secret = local ? TEST_SECRET : env.TURNSTILE_SECRET;
	if (!secret) return false;

	const body = new FormData();
	body.set('secret', secret);
	body.set('response', token);
	if (ip) body.set('remoteip', ip);
	try {
		const response = await fetchFn(VERIFY, {
			method: 'POST',
			body,
			signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS)
		});
		if (!response.ok) return false;
		const answer: { success?: unknown; hostname?: unknown } = await response.json();
		if (answer.success !== true) return false;
		// The test secret answers with a made-up hostname.
		return local || answer.hostname === new URL(env.ORIGIN).hostname;
	} catch {
		return false;
	}
}
