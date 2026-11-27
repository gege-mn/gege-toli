import { fail, redirect } from '@sveltejs/kit';
import { setSentCookie } from '#lib/server/account.ts';
import { requestSignIn } from '#lib/server/auth/service.ts';
import { turnstileSiteKey } from '#lib/server/auth/turnstile.ts';
import { nextOf, routeWithNext, safeNext } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import { localeOfPath } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';
import { privatePage } from '#lib/server/cache.ts';

export const load: PageServerLoad = (event) => {
	privatePage(event);
	return {
		siteKey: turnstileSiteKey(bindings(event)),
		redirectTo: nextOf(event.url),
		signedIn: event.locals.user !== null,
		deleted: event.url.searchParams.has('deleted')
	};
};

const STATUS = { email: 400, turnstile: 400, limited: 429, unavailable: 503 } as const;

function clientAddress(event: { getClientAddress: () => string }): string | null {
	try {
		return event.getClientAddress();
	} catch {
		return null;
	}
}

export const actions: Actions = {
	default: async (event) => {
		const env = bindings(event);
		const form = await event.request.formData();
		const email = form.get('email');
		const redirectTo = safeNext(form.get('redirectTo'));
		const result = await requestSignIn(env.DB, env, {
			email,
			ip: clientAddress(event),
			turnstileToken: form.get('cf-turnstile-response'),
			locale: localeOfPath(event.url.pathname),
			redirectTo
		});
		if (!result.ok) {
			return fail(STATUS[result.code], {
				code: result.code,
				email: typeof email === 'string' ? email.slice(0, 254) : ''
			});
		}
		setSentCookie(event.cookies, result.email, env.ORIGIN);
		redirect(303, routeWithNext(event.url, '/signin/sent', redirectTo));
	}
};
