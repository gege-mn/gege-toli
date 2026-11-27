import { beginPasskeyCheck, finishPasskeyCheck } from '#lib/server/auth/service.ts';
import { ceremony } from '../ceremony.ts';
import type { RequestHandler } from './$types';

/** Confirms a passkey for editor actions: `{ step: 'begin' }`, then `{ step: 'finish', response }`. */
export const POST: RequestHandler = (event) =>
	ceremony(event, ({ db, env, user, body }) =>
		body.step === 'begin'
			? beginPasskeyCheck(db, env, event.cookies, user)
			: finishPasskeyCheck(db, env, event.cookies, user, body.response)
	);
