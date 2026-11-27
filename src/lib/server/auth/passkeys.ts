import {
	generateAuthenticationOptions,
	generateRegistrationOptions,
	verifyAuthenticationResponse,
	verifyRegistrationResponse,
	type AuthenticationResponseJSON,
	type AuthenticatorTransport,
	type PublicKeyCredentialCreationOptionsJSON,
	type PublicKeyCredentialRequestOptionsJSON,
	type RegistrationResponseJSON
} from '@simplewebauthn/server';
import { fromBase64Url, toBase64Url } from './crypto.ts';
import { CHALLENGE_MINUTES } from './cookies.ts';

export const RP_NAME = 'Gege Toli';

/** A passkey as the `passkeys` table keeps it. */
export interface StoredPasskey {
	/** Credential id, base64url. */
	id: string;
	/** COSE public key, base64url. */
	publicKey: string;
	counter: number;
	transports: AuthenticatorTransport[] | null;
}

export type { AuthenticationResponseJSON, RegistrationResponseJSON };

const TIMEOUT_MS = CHALLENGE_MINUTES * 60 * 1000;

/** The relying party for a site address: its host name, so the same code works on localhost. */
export function relyingParty(origin: string | URL) {
	const url = new URL(origin);
	return { rpID: url.hostname, rpName: RP_NAME, origin: url.origin };
}

const descriptor = (p: Pick<StoredPasskey, 'id' | 'transports'>) => ({
	id: p.id,
	...(p.transports?.length ? { transports: p.transports } : {})
});

/**
 * Options for adding a passkey. `label` is what the person's passkey manager
 * shows; the user handle is their number, never their address. Keep
 * `options.challenge` in `challenges` for the verification.
 */
export function registrationOptions(input: {
	origin: string | URL;
	user: { id: number; label: string };
	existing: Pick<StoredPasskey, 'id' | 'transports'>[];
}): Promise<PublicKeyCredentialCreationOptionsJSON> {
	const { rpID, rpName } = relyingParty(input.origin);
	return generateRegistrationOptions({
		rpID,
		rpName,
		userName: input.user.label,
		userDisplayName: input.user.label,
		userID: new TextEncoder().encode(`toli:${input.user.id}`),
		timeout: TIMEOUT_MS,
		attestationType: 'none',
		excludeCredentials: input.existing.map(descriptor),
		authenticatorSelection: { residentKey: 'preferred', userVerification: 'preferred' }
	});
}

/** The new passkey to store, or null when the browser's answer does not hold. */
export async function verifyRegistration(input: {
	origin: string | URL;
	response: RegistrationResponseJSON;
	expectedChallenge: string;
}): Promise<StoredPasskey | null> {
	const { rpID, origin } = relyingParty(input.origin);
	try {
		const result = await verifyRegistrationResponse({
			response: input.response,
			expectedChallenge: input.expectedChallenge,
			expectedOrigin: origin,
			expectedRPID: rpID,
			requireUserVerification: false
		});
		if (!result.verified) return null;
		const { credential } = result.registrationInfo;
		return {
			id: credential.id,
			publicKey: toBase64Url(credential.publicKey),
			counter: credential.counter,
			transports: (credential.transports as AuthenticatorTransport[] | undefined) ?? null
		};
	} catch {
		return null;
	}
}

/** Options for confirming one of the signed-in person's passkeys before editor actions. */
export function authenticationOptions(input: {
	origin: string | URL;
	passkeys: Pick<StoredPasskey, 'id' | 'transports'>[];
}): Promise<PublicKeyCredentialRequestOptionsJSON> {
	return generateAuthenticationOptions({
		rpID: relyingParty(input.origin).rpID,
		timeout: TIMEOUT_MS,
		allowCredentials: input.passkeys.map(descriptor),
		userVerification: 'preferred'
	});
}

/**
 * Checks the browser's answer against the stored passkey whose id it names
 * (`response.id`). Returns the counter to store, or null.
 */
export async function verifyAuthentication(input: {
	origin: string | URL;
	response: AuthenticationResponseJSON;
	expectedChallenge: string;
	passkey: StoredPasskey;
}): Promise<{ counter: number } | null> {
	const { rpID, origin } = relyingParty(input.origin);
	if (input.response.id !== input.passkey.id) return null;
	try {
		const result = await verifyAuthenticationResponse({
			response: input.response,
			expectedChallenge: input.expectedChallenge,
			expectedOrigin: origin,
			expectedRPID: rpID,
			requireUserVerification: false,
			credential: {
				id: input.passkey.id,
				publicKey: fromBase64Url(input.passkey.publicKey),
				counter: input.passkey.counter,
				...(input.passkey.transports ? { transports: input.passkey.transports } : {})
			}
		});
		return result.verified ? { counter: result.authenticationInfo.newCounter } : null;
	} catch {
		return null;
	}
}
