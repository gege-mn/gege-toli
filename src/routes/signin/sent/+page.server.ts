import { SENT_COOKIE } from '#lib/server/account.ts';
import { normalizeEmail } from '#lib/server/auth/email.ts';
import { isLocalOrigin } from '#lib/server/auth/origin.ts';
import { nextOf } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => ({
	email: normalizeEmail(event.cookies.get(SENT_COOKIE)),
	redirectTo: nextOf(event.url),
	dev: isLocalOrigin(bindings(event).ORIGIN)
});
