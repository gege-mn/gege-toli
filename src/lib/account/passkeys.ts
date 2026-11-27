// The browser's half of the passkey ceremonies: ask the site for options, let
// the browser and the person's authenticator answer, hand the answer back.
// The endpoints are `/account/passkeys/register` and `/account/passkeys/check`.

import {
	browserSupportsWebAuthn,
	startAuthentication,
	startRegistration,
	WebAuthnError
} from '@simplewebauthn/browser';

export type Outcome =
	{ ok: true } | { ok: false; reason: 'unsupported' | 'cancelled' | 'passkey-needed' | 'failed' };

type Answer = { ok: true; options?: unknown } | { ok: false; code?: string };

export const REGISTER = '/account/passkeys/register';
export const CHECK = '/account/passkeys/check';

async function post(path: string, body: object): Promise<Answer> {
	try {
		const response = await fetch(path, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		});
		return await response.json<Answer>();
	} catch {
		return { ok: false };
	}
}

const refused = (answer: Answer): Outcome => ({
	ok: false,
	reason: !answer.ok && answer.code === 'passkey-needed' ? 'passkey-needed' : 'failed'
});

// The person closing the browser's prompt, or letting it time out, is not a failure of theirs.
function fromError(e: unknown): Outcome {
	const name = e instanceof WebAuthnError ? (e.cause as Error | undefined)?.name : undefined;
	if (
		(e instanceof WebAuthnError && e.code === 'ERROR_CEREMONY_ABORTED') ||
		name === 'NotAllowedError' ||
		(e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'AbortError'))
	) {
		return { ok: false, reason: 'cancelled' };
	}
	return { ok: false, reason: 'failed' };
}

/** Adds a passkey to the signed-in person's account, under the name they gave it. */
export async function addPasskey(name: string): Promise<Outcome> {
	if (!browserSupportsWebAuthn()) return { ok: false, reason: 'unsupported' };
	const begun = await post(REGISTER, { step: 'begin' });
	if (!begun.ok) return refused(begun);
	let response;
	try {
		response = await startRegistration({ optionsJSON: begun.options as never });
	} catch (e) {
		return fromError(e);
	}
	const done = await post(REGISTER, { step: 'finish', response, name });
	return done.ok ? { ok: true } : refused(done);
}

/** Confirms one of the person's passkeys, which lets this session take editor actions for a while. */
export async function confirmPasskey(): Promise<Outcome> {
	if (!browserSupportsWebAuthn()) return { ok: false, reason: 'unsupported' };
	const begun = await post(CHECK, { step: 'begin' });
	if (!begun.ok) return refused(begun);
	let response;
	try {
		response = await startAuthentication({ optionsJSON: begun.options as never });
	} catch (e) {
		return fromError(e);
	}
	const done = await post(CHECK, { step: 'finish', response });
	return done.ok ? { ok: true } : refused(done);
}
