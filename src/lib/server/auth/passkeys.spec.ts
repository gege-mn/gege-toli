import { isoCBOR } from '@simplewebauthn/server/helpers';
import { beforeAll, describe, expect, it } from 'vitest';
import { fromBase64Url, toBase64Url } from './crypto.ts';
import {
	authenticationOptions,
	registrationOptions,
	relyingParty,
	verifyAuthentication,
	verifyRegistration,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON,
	type StoredPasskey
} from './passkeys.ts';

const ORIGIN = 'http://localhost:5173';

const concat = (...parts: Uint8Array[]) => {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
};
const sha256 = async (bytes: Uint8Array<ArrayBuffer>) =>
	new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
const utf8 = (text: string) => new TextEncoder().encode(text);
const u32 = (n: number) => Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);

// WebCrypto signs ECDSA as r || s; WebAuthn carries an ASN.1 DER sequence.
function der(raw: Uint8Array) {
	const int = (b: Uint8Array) => {
		let i = 0;
		while (i < b.length - 1 && b[i] === 0) i++;
		const v = b.slice(i);
		return v[0] & 0x80
			? concat(Uint8Array.of(2, v.length + 1, 0), v)
			: concat(Uint8Array.of(2, v.length), v);
	};
	const body = concat(int(raw.slice(0, 32)), int(raw.slice(32)));
	return concat(Uint8Array.of(0x30, body.length), body);
}

/** A software authenticator: one P-256 passkey for one site. */
class Authenticator {
	credentialId = crypto.getRandomValues(new Uint8Array(16));
	counter = 0;
	keys!: CryptoKeyPair;
	constructor(readonly origin: string) {}

	async init() {
		this.keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
			'sign',
			'verify'
		]);
		return this;
	}

	async authData(flags: number, attested?: Uint8Array) {
		const rpIdHash = await sha256(utf8(new URL(this.origin).hostname));
		return concat(rpIdHash, Uint8Array.of(flags), u32(this.counter), attested ?? new Uint8Array());
	}

	async register(challenge: string, origin = this.origin): Promise<RegistrationResponseJSON> {
		const jwk = await crypto.subtle.exportKey('jwk', this.keys.publicKey);
		const cose = isoCBOR.encode(
			new Map<number, number | Uint8Array>([
				[1, 2],
				[3, -7],
				[-1, 1],
				[-2, fromBase64Url(jwk.x!)],
				[-3, fromBase64Url(jwk.y!)]
			])
		);
		const attested = concat(
			new Uint8Array(16),
			Uint8Array.of(0, this.credentialId.length),
			this.credentialId,
			cose
		);
		const authData = await this.authData(0x01 | 0x04 | 0x40, attested);
		const attestationObject = isoCBOR.encode(
			new Map<string, string | Uint8Array | Map<string, never>>([
				['fmt', 'none'],
				['attStmt', new Map<string, never>()],
				['authData', authData]
			])
		);
		const clientData = utf8(
			JSON.stringify({ type: 'webauthn.create', challenge, origin, crossOrigin: false })
		);
		const id = toBase64Url(this.credentialId);
		return {
			id,
			rawId: id,
			type: 'public-key',
			response: {
				clientDataJSON: toBase64Url(clientData),
				attestationObject: toBase64Url(attestationObject),
				transports: ['internal', 'hybrid']
			},
			clientExtensionResults: {}
		};
	}

	async authenticate(challenge: string, origin = this.origin): Promise<AuthenticationResponseJSON> {
		this.counter++;
		const authData = await this.authData(0x01 | 0x04);
		const clientData = utf8(
			JSON.stringify({ type: 'webauthn.get', challenge, origin, crossOrigin: false })
		);
		const signed = concat(authData, await sha256(clientData));
		const raw = new Uint8Array(
			await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, this.keys.privateKey, signed)
		);
		const id = toBase64Url(this.credentialId);
		return {
			id,
			rawId: id,
			type: 'public-key',
			response: {
				clientDataJSON: toBase64Url(clientData),
				authenticatorData: toBase64Url(authData),
				signature: toBase64Url(der(raw))
			},
			clientExtensionResults: {}
		};
	}
}

describe('relyingParty', () => {
	it('is the site’s host name, Gege Toli, on any address', () => {
		expect(relyingParty('https://toli.gege.mn/w/5')).toEqual({
			rpID: 'toli.gege.mn',
			rpName: 'Gege Toli',
			origin: 'https://toli.gege.mn'
		});
		expect(relyingParty(ORIGIN)).toEqual({
			rpID: 'localhost',
			rpName: 'Gege Toli',
			origin: ORIGIN
		});
	});
});

describe('passkeys', () => {
	let device: Authenticator;
	let stored: StoredPasskey;
	beforeAll(async () => {
		device = await new Authenticator(ORIGIN).init();
	});

	it('offers registration under the person’s number, not their address, leaving out passkeys they have', async () => {
		const options = await registrationOptions({
			origin: ORIGIN,
			user: { id: 5, label: 'Bayar Dorj' },
			existing: [
				{ id: 'AAAA', transports: ['usb'] },
				{ id: 'BBBB', transports: null }
			]
		});
		expect(options.rp).toEqual({ id: 'localhost', name: 'Gege Toli' });
		expect(options.user.name).toBe('Bayar Dorj');
		expect(new TextDecoder().decode(fromBase64Url(options.user.id))).toBe('toli:5');
		expect(options.attestation).toBe('none');
		expect(options.timeout).toBe(300_000);
		expect(options.excludeCredentials).toEqual([
			{ id: 'AAAA', type: 'public-key', transports: ['usb'] },
			{ id: 'BBBB', type: 'public-key' }
		]);
		expect(fromBase64Url(options.challenge).length).toBeGreaterThanOrEqual(32);
	});

	it('registers a passkey and returns what the table keeps', async () => {
		const options = await registrationOptions({
			origin: ORIGIN,
			user: { id: 5, label: '#5' },
			existing: []
		});
		const result = await verifyRegistration({
			origin: ORIGIN,
			response: await device.register(options.challenge),
			expectedChallenge: options.challenge
		});
		expect(result).not.toBeNull();
		stored = result!;
		expect(stored.id).toBe(toBase64Url(device.credentialId));
		expect(stored.publicKey).toMatch(/^[A-Za-z0-9_-]+$/);
		expect(stored.counter).toBe(0);
		expect(stored.transports).toEqual(['internal', 'hybrid']);
	});

	it('refuses a registration for another challenge or another site', async () => {
		const options = await registrationOptions({
			origin: ORIGIN,
			user: { id: 5, label: '#5' },
			existing: []
		});
		const other = await registrationOptions({
			origin: ORIGIN,
			user: { id: 5, label: '#5' },
			existing: []
		});
		expect(
			await verifyRegistration({
				origin: ORIGIN,
				response: await device.register(other.challenge),
				expectedChallenge: options.challenge
			})
		).toBeNull();
		expect(
			await verifyRegistration({
				origin: ORIGIN,
				response: await device.register(options.challenge, 'https://evil.example'),
				expectedChallenge: options.challenge
			})
		).toBeNull();
		expect(
			await verifyRegistration({
				origin: ORIGIN,
				response: { garbage: true } as unknown as RegistrationResponseJSON,
				expectedChallenge: options.challenge
			})
		).toBeNull();
	});

	it('asks for one of the person’s own passkeys', async () => {
		const options = await authenticationOptions({ origin: ORIGIN, passkeys: [stored] });
		expect(options.rpId).toBe('localhost');
		expect(options.allowCredentials).toEqual([
			{ id: stored.id, type: 'public-key', transports: ['internal', 'hybrid'] }
		]);
	});

	it('confirms a passkey and returns its new counter', async () => {
		const options = await authenticationOptions({ origin: ORIGIN, passkeys: [stored] });
		const result = await verifyAuthentication({
			origin: ORIGIN,
			response: await device.authenticate(options.challenge),
			expectedChallenge: options.challenge,
			passkey: stored
		});
		expect(result).toEqual({ counter: 1 });
		stored = { ...stored, counter: result!.counter };
	});

	it('refuses a replayed counter, a wrong challenge, another site and another passkey', async () => {
		const options = await authenticationOptions({ origin: ORIGIN, passkeys: [stored] });
		const confirm = (response: AuthenticationResponseJSON, passkey = stored) =>
			verifyAuthentication({
				origin: ORIGIN,
				response,
				expectedChallenge: options.challenge,
				passkey
			});

		const good = await device.authenticate(options.challenge);
		expect(await confirm(good, { ...stored, counter: 5 })).toBeNull();
		expect(await confirm(await device.authenticate('d3Jvbmc'))).toBeNull();
		expect(
			await confirm(await device.authenticate(options.challenge, 'https://evil.example'))
		).toBeNull();

		const stranger = await new Authenticator(ORIGIN).init();
		const theirs = await stranger.authenticate(options.challenge);
		expect(await confirm(theirs)).toBeNull();
		expect(await confirm({ ...theirs, id: stored.id, rawId: stored.id })).toBeNull();
		expect(await confirm(good)).toEqual({ counter: 2 });
	});
});
