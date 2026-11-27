import { fail, redirect } from '@sveltejs/kit';
import { clearSentCookie } from '#lib/server/account.ts';
import { checkSignInToken, verifySignIn } from '#lib/server/auth/service.ts';
import { nextOf, nextOr, routeWithNext, safeNext } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Actions, PageServerLoad } from './$types';

// The token is in the address: it is kept out of caches, and out of the
// Referer of anything the page loads or links to.
const PRIVATE = { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' };

/** Only looks: mail scanners open links, and a GET that used the token would spend it. */
export const load: PageServerLoad = async (event) => {
	event.setHeaders(PRIVATE);
	const token = event.url.searchParams.get('token');
	const valid = await checkSignInToken(bindings(event).DB, token);
	return { token: valid ? token : null, redirectTo: nextOf(event.url) };
};

export const actions: Actions = {
	default: async (event) => {
		const env = bindings(event);
		const form = await event.request.formData();
		const next = safeNext(form.get('redirectTo'));
		const result = await verifySignIn(env.DB, env, event.cookies, form.get('token'));
		if (!result.ok) return fail(result.code === 'blocked' ? 403 : 400, { code: result.code });
		clearSentCookie(event.cookies, env.ORIGIN);
		redirect(
			303,
			result.ready ? nextOr(event.url, next) : routeWithNext(event.url, '/account/setup', next)
		);
	}
};
