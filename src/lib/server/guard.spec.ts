import { isHttpError, isRedirect } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import type { SessionUser } from '../session.ts';
import { safeNext } from './auth/next.ts';
import {
	allowed,
	andBack,
	freshPasskey,
	hereOf,
	nextOr,
	ready,
	routeWithNext,
	signedIn,
	type GuardEvent
} from './guard.ts';

const person = (over: Partial<SessionUser> = {}): SessionUser => ({
	id: 7,
	role: 'contributor',
	name: null,
	display: 'named',
	ready: true,
	passkeyFresh: false,
	...over
});

const event = (path: string, user: SessionUser | null = null): GuardEvent => ({
	url: new URL(path, 'https://toli.gege.mn'),
	locals: { user }
});

/** Where a guard sent the person, or what it answered, or the person it let through. */
function outcome(run: () => SessionUser): string | number | SessionUser {
	try {
		return run();
	} catch (e) {
		if (isRedirect(e)) return `${e.status} ${e.location}`;
		if (isHttpError(e)) return e.status;
		throw e;
	}
}

describe('safeNext', () => {
	it('keeps a path on this site, with its query and hash', () => {
		expect(safeNext('/en/w/5?tab=history#top')).toBe('/en/w/5?tab=history#top');
		expect(safeNext('/')).toBe('/');
		expect(safeNext('/mn/account')).toBe('/mn/account');
	});

	it('refuses another site however it is written, and the sign-in pages', () => {
		for (const bad of [
			'https://evil.example/',
			'//evil.example',
			'/\\evil.example',
			'\\\\evil.example',
			'javascript:alert(1)',
			'evil.example',
			'/a\nb',
			'',
			'/' + 'a'.repeat(1100),
			'/signin',
			'/en/signin/sent',
			'/mn/auth/verify?token=x',
			'/signout',
			42,
			null
		]) {
			expect(safeNext(bad), String(bad)).toBeNull();
		}
		expect(safeNext('/signing-off')).toBe('/signing-off');
	});

	it('refuses paths that resolve, or a browser reads, as another host', () => {
		for (const bad of [
			'/.//evil.example',
			'/..//evil.example',
			'/a/..//evil.example',
			'/a/./..//evil.example',
			'/%2e//evil.example',
			'/%2E%2e//evil.example',
			'/.%2e//evil.example',
			'/%2e/%2e%2e//evil.example',
			'/%2F%2Fevil.example',
			'/%2f/evil.example',
			'/%5Cevil.example',
			'/%5cevil.example',
			'/\\evil.example',
			'/\t/evil.example',
			'/\n/evil.example',
			'/\r\n/evil.example',
			'/./\\evil.example',
			'https:evil.example',
			'https:/evil.example',
			'http://evil.example',
			'/.',
			'/..',
			'/a/..',
			'/a/%2e%2e?x=1'
		]) {
			expect(safeNext(bad), JSON.stringify(bad)).toBeNull();
		}
	});

	it('keeps dots and encodings that are not segments or slashes', () => {
		expect(safeNext('/w/5.json')).toBe('/w/5.json');
		expect(safeNext('/a..b/c')).toBe('/a..b/c');
		expect(safeNext('/search?q=..%2F%2F')).toBe('/search?q=..%2F%2F');
		expect(safeNext('/search?q=%D0%B0')).toBe('/search?q=%D0%B0');
		expect(safeNext('/a#/..//evil.example')).toBe('/a#/..//evil.example');
	});
});

describe('the guards', () => {
	it('send the signed-out to sign in, in the page’s language, to come back', () => {
		expect(outcome(() => signedIn(event('/w/5')))).toBe('303 /signin?redirectTo=%2Fw%2F5');
		expect(outcome(() => signedIn(event('/mn/w/5?tab=x')))).toBe(
			'303 /mn/signin?redirectTo=%2Fmn%2Fw%2F5%3Ftab%3Dx'
		);
		expect(outcome(() => ready(event('/en/suggest')))).toBe(
			'303 /en/signin?redirectTo=%2Fen%2Fsuggest'
		);
	});

	it('come back to the page, not to a form action on it', () => {
		const url = new URL('https://toli.gege.mn/en/w/5?/vote&tab=x');
		expect(hereOf(url)).toBe('/en/w/5?tab=x');
		expect(outcome(() => signedIn({ url, locals: { user: null } }))).toBe(
			'303 /en/signin?redirectTo=%2Fen%2Fw%2F5%3Ftab%3Dx'
		);
	});

	it('send someone without a name or the terms to the setup', () => {
		const user = person({ ready: false });
		expect(outcome(() => signedIn(event('/en/w/5', user)))).toBe(user);
		expect(outcome(() => ready(event('/en/w/5', user)))).toBe(
			'303 /en/account/setup?redirectTo=%2Fen%2Fw%2F5'
		);
		expect(outcome(() => allowed(event('/mn/w/5', user), 'suggest'))).toBe(
			'303 /mn/account/setup?redirectTo=%2Fmn%2Fw%2F5'
		);
	});

	it('send an editor without a recent passkey check to the account page’s check', () => {
		const editor = person({ role: 'editor' });
		expect(outcome(() => freshPasskey(event('/admin', editor)))).toBe(
			'303 /account?passkey=1&redirectTo=%2Fadmin'
		);
		expect(outcome(() => allowed(event('/en/admin/q/3', editor), 'decide'))).toBe(
			'303 /en/account?passkey=1&redirectTo=%2Fen%2Fadmin%2Fq%2F3'
		);
		const fresh = { ...editor, passkeyFresh: true };
		expect(outcome(() => allowed(event('/en/admin/q/3', fresh), 'decide'))).toBe(fresh);
		expect(outcome(() => allowed(event('/en/admin', editor), 'see-admin'))).toBe(editor);
	});

	it('answer 403 to a role too low, or to what the policy refuses', () => {
		expect(outcome(() => allowed(event('/en/admin', person()), 'see-admin'))).toBe(403);
		const editor = person({ id: 3, role: 'editor', passkeyFresh: true });
		expect(outcome(() => allowed(event('/en/admin', editor), 'second', { first: 3 }))).toBe(403);
		expect(outcome(() => allowed(event('/en/admin', editor), 'second', { first: 4 }))).toBe(editor);
	});

	it('build routes and the way back in the page’s language', () => {
		const url = new URL('https://toli.gege.mn/en/account');
		expect(routeWithNext(url, '/signin', '/en/w/5')).toBe('/en/signin?redirectTo=%2Fen%2Fw%2F5');
		expect(routeWithNext(url, '/signin', null)).toBe('/en/signin');
		// From a page to where something is asked, and back to it as it was, its form's action aside.
		const asking = new URL('https://toli.gege.mn/en/review?tab=unchecked&at=5&/confirm');
		expect(andBack(asking, '/account?passkey=1')).toBe(
			'/en/account?passkey=1&redirectTo=%2Fen%2Freview%3Ftab%3Dunchecked%26at%3D5'
		);
		expect(nextOr(url, '/en/w/5')).toBe('/en/w/5');
		expect(nextOr(url, 'https://evil.example')).toBe('/en');
		expect(nextOr(new URL('https://toli.gege.mn/w/1'), null, '/account')).toBe('/account');
	});
});
