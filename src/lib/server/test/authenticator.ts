import { isoCBOR } from '@simplewebauthn/server/helpers';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '../auth/passkeys.ts';
import { fromBase64Url, toBase64Url } from '../auth/crypto.ts';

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
export class Authenticator {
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
