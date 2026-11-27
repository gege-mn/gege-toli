import { beginPasskeyRegistration, finishPasskeyRegistration } from '#lib/server/auth/service.ts';
import { localeOfPath } from '#lib/shell/locale.ts';
import { ceremony } from '../ceremony.ts';
import type { RequestHandler } from './$types';

/** Adds a passkey: `{ step: 'begin' }` for the options, then `{ step: 'finish', response, name }`. */
export const POST: RequestHandler = (event) =>
	ceremony(event, ({ db, env, user, body }) =>
		body.step === 'begin'
			? beginPasskeyRegistration(db, env, event.cookies, user)
			: finishPasskeyRegistration(db, env, event.cookies, user, {
					response: body.response,
					name: body.name,
					locale: localeOfPath(event.url.pathname)
				})
	);
