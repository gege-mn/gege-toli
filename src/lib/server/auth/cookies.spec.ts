import type { Cookies } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import {
	CHALLENGE_COOKIE,
	SESSION_COOKIE,
	challengeCookieOptions,
	challengeExpiresAt,
	clearSessionCookie,
	cookieName,
	sessionCookieOptions,
	sessionExpiresAt,
	setChallengeCookie,
	setSessionCookie
} from './cookies.ts';

describe('the session cookie', () => {
	it('is __Host-toli-session: HttpOnly, Secure, SameSite=Lax, path /, no Domain, 30 days', () => {
		expect(cookieName(SESSION_COOKIE, 'https://toli.gege.mn')).toBe('__Host-toli-session');
		expect(sessionCookieOptions('https://toli.gege.mn')).toEqual({
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: 30 * 24 * 60 * 60
		});
	});

	it('goes without Secure only over http on this machine', () => {
		expect(sessionCookieOptions('http://localhost:5173').secure).toBe(false);
		expect(sessionCookieOptions('http://127.0.0.1:8787').secure).toBe(false);
		expect(sessionCookieOptions('https://localhost:5173').secure).toBe(true);
		expect(sessionCookieOptions('http://toli.gege.mn').secure).toBe(true);
		expect(sessionCookieOptions('http://localhost.example.com').secure).toBe(true);
	});

	it('takes the __Host- prefix but over http on this machine, where a browser would drop it', () => {
		expect(cookieName(SESSION_COOKIE, 'http://localhost:5173')).toBe('toli-session');
		expect(cookieName(SESSION_COOKIE, 'http://localhost:4173')).toBe('toli-session');
		expect(cookieName(SESSION_COOKIE, 'https://localhost:5173')).toBe('__Host-toli-session');
		expect(cookieName(SESSION_COOKIE, 'http://toli.gege.mn')).toBe('__Host-toli-session');
		expect(cookieName(CHALLENGE_COOKIE, 'https://toli.gege.mn')).toBe('__Host-toli-challenge');
	});

	it('ends 30 days after it is opened or renewed', () => {
		expect(sessionExpiresAt(new Date('2026-11-28T10:00:00.000Z'))).toBe('2026-12-28T10:00:00.000Z');
	});

	it('is set and cleared with the same path and flags', () => {
		const cookies = { set: vi.fn(), delete: vi.fn() } as unknown as Cookies;
		setSessionCookie(cookies, 'token', 'https://toli.gege.mn');
		clearSessionCookie(cookies, 'https://toli.gege.mn');
		expect(cookies.set).toHaveBeenCalledWith(
			'__Host-toli-session',
			'token',
			sessionCookieOptions('https://toli.gege.mn')
		);
		expect(cookies.delete).toHaveBeenCalledWith('__Host-toli-session', {
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax'
		});
	});
});

describe('the challenge cookie', () => {
	it('lives five minutes, with the session cookie’s flags', () => {
		expect(challengeCookieOptions('https://toli.gege.mn')).toEqual({
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: 300
		});
		expect(challengeExpiresAt(new Date('2026-11-28T10:00:00.000Z'))).toBe(
			'2026-11-28T10:05:00.000Z'
		);
		const cookies = { set: vi.fn() } as unknown as Cookies;
		setChallengeCookie(cookies, 'id', 'http://localhost:5173');
		expect(cookies.set).toHaveBeenCalledWith(CHALLENGE_COOKIE, 'id', {
			path: '/',
			httpOnly: true,
			secure: false,
			sameSite: 'lax',
			maxAge: 300
		});
	});
});
