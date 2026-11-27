import { beforeAll, describe, expect, it } from 'vitest';
import { fromBase64Url, toBase64Url } from './crypto.ts';
import { Authenticator } from '../test/authenticator.ts';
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
