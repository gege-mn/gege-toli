import { sentTo } from '#lib/server/account.ts';
import { normalizeEmail } from '#lib/server/auth/email.ts';
import { isDevelopment } from '#lib/server/auth/origin.ts';
import { nextOf } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	const { ORIGIN } = bindings(event);
	return {
		email: normalizeEmail(sentTo(event.cookies, ORIGIN)),
		redirectTo: nextOf(event.url),
		dev: isDevelopment(ORIGIN)
	};
};
