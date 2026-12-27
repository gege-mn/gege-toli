import type { Cookies } from '@sveltejs/kit';
import { fullName, type NamePart } from '../../contributors.ts';
import type { SessionUser } from '../../session.ts';
import {
	challengeId,
	clearChallengeCookie,
	clearSessionCookie,
	sessionToken,
	setChallengeCookie,
	setSessionCookie
} from './cookies.ts';
import { isToken, sha256Hex } from './crypto.ts';
import { normalizeEmail } from './email.ts';
import { dropEndedIpRows, limitSignInEmail, limitSignInIp } from './limits.ts';
import { isPasskeyRecent } from '../policy.ts';
import { mailFailure, sendNotice, sendSignInLink, type MailEnv, type Notice } from './mail.ts';
import { safeNext } from './next.ts';
import { dropProof } from './name-requests.ts';
import { readName, type FullName, type NameResult, type NameValues } from './names.ts';
import {
	authenticationOptions,
	registrationOptions,
	verifyAuthentication,
	verifyRegistration,
	type AuthenticationResponseJSON,
	type RegistrationResponseJSON
} from './passkeys.ts';
import {
	addPasskey,
	consumeChallenge,
	consumeLoginToken,
	countPasskeys,
	createChallenge,
	createLoginToken,
	createSession,
	deletePasskey,
	deleteSession,
	findOrCreateUser,
	findSession,
	findUserByEmail,
	getPasskey,
	listPasskeys,
	markSessionPasskey,
	passkeyName,
	peekLoginToken,
	setTermsAccepted,
	setUserDisplay,
	setUserName,
	usePasskey,
	type ChallengePurpose
} from './store.ts';
import type { TurnstileEnv } from './turnstile.ts';
import { verifyTurnstile } from './turnstile.ts';

export type AuthEnv = MailEnv & TurnstileEnv;

export interface Deps {
	now?: Date;
	/** Turnstile's siteverify. */
	fetch?: typeof fetch;
	/** What sends the link; `sendSignInLink` (Ray, or the terminal locally). */
	send?: typeof sendSignInLink;
	/** What sends a passkey notice; `sendNotice`. */
	notify?: typeof sendNotice;
}

type Fail<C extends string> = { ok: false; code: C };

// Sign-in links

const PREFIX: Record<string, string> = { 'mn-Mong': '', 'mn-MN': '/mn', en: '/en' };

/**
 * Where a sign-in link points: the verify page in the language the person
 * asked in, with where they were going (`redirectTo`, a path on the site), so
 * that a link opened in another browser still takes them there.
 */
export function signInLink(
	origin: string,
	locale: string,
	token: string,
	redirectTo?: string | null
): string {
	const url = new URL(`${PREFIX[locale] ?? ''}/auth/verify`, origin);
	url.searchParams.set('token', token);
	const next = safeNext(redirectTo);
	if (next) url.searchParams.set('redirectTo', next);
	return url.href;
}

export type SignInRequest =
	| { ok: true; email: string }
	| Fail<'email' | 'turnstile' | 'unavailable'>
	| { ok: false; code: 'limited'; retryAfter: number };

/**
 * Sends a sign-in link. The answer is the same whether or not the address has
 * an account (a first sign-in makes one), and a blocked person is silently sent
 * nothing. The IP is counted before Turnstile is asked, the address after it,
 * so nobody can use up another person's sign-ins without solving it, and then
 * only from their own network (`limitSignInEmail`).
 */
export async function requestSignIn(
	db: D1Database,
	env: AuthEnv,
	input: {
		email: unknown;
		ip: string | null;
		turnstileToken: unknown;
		locale: string;
		redirectTo?: unknown;
	},
	deps: Deps = {}
): Promise<SignInRequest> {
	const now = deps.now ?? new Date();
	const email = normalizeEmail(input.email);
	if (!email) return { ok: false, code: 'email' };

	if (input.ip) {
		await dropEndedIpRows(db, now);
		const byIp = await limitSignInIp(db, input.ip, now);
		if (!byIp.ok) return { ok: false, code: 'limited', retryAfter: byIp.retryAfter };
	}
	if (!(await verifyTurnstile(env, input.turnstileToken, input.ip, deps.fetch))) {
		return { ok: false, code: 'turnstile' };
	}
	const byEmail = await limitSignInEmail(db, email, input.ip, now);
	if (!byEmail.ok) return { ok: false, code: 'limited', retryAfter: byEmail.retryAfter };

	const user = await findUserByEmail(db, email);
	if (user?.blocked_at) return { ok: true, email };

	const { token, hash } = await createLoginToken(db, email, now);
	try {
		await (deps.send ?? sendSignInLink)(env, {
			email,
			link: signInLink(env.ORIGIN, input.locale, token, safeNext(input.redirectTo)),
			tokenHash: hash,
			locale: input.locale
		});
	} catch (e) {
		console.error('sign-in mail failed:', mailFailure(e));
		return { ok: false, code: 'unavailable' };
	}
	return { ok: true, email };
}

/**
 * Whether a link's token still works, without using it. The verify page
 * should answer a GET with this and a button, and use the token only on the
 * POST: mail scanners open links, and would otherwise spend them.
 */
export const checkSignInToken = (db: D1Database, token: unknown, now = new Date()) =>
	isToken(token) ? peekLoginToken(db, token, now) : Promise.resolve(false);

export type SignInResult =
	{ ok: true; userId: number; created: boolean; ready: boolean } | Fail<'invalid' | 'blocked'>;

/** Uses a link's token and opens a session, making the person a contributor on their first sign-in. */
export async function verifySignIn(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	token: unknown,
	now = new Date()
): Promise<SignInResult> {
	if (!isToken(token)) return { ok: false, code: 'invalid' };
	const email = await consumeLoginToken(db, token, now);
	if (!email) return { ok: false, code: 'invalid' };
	const { user, created } = await findOrCreateUser(db, email, now);
	if (user.blocked_at) return { ok: false, code: 'blocked' };

	// A session already in this browser, perhaps someone else's, never carries over.
	const previous = await sessionIdOf(cookies, env.ORIGIN);
	if (previous) await deleteSession(db, previous);
	const session = await createSession(db, user.id, now);
	setSessionCookie(cookies, session.token, env.ORIGIN);
	return {
		ok: true,
		userId: user.id,
		created,
		ready: user.name !== null && user.terms_at !== null
	};
}

/** The session id (the SHA-256 of the cookie's token) this browser holds, if it holds one. */
export async function sessionIdOf(cookies: Cookies, origin: string): Promise<string | null> {
	const token = sessionToken(cookies, origin);
	return isToken(token) ? sha256Hex(token) : null;
}

export async function signOut(db: D1Database, env: AuthEnv, cookies: Cookies) {
	const id = await sessionIdOf(cookies, env.ORIGIN);
	if (id) await deleteSession(db, id);
	clearSessionCookie(cookies, env.ORIGIN);
}

/** Ends every session of the person, this one too. */
export async function signOutEverywhere(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	userId: number
) {
	await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
	clearSessionCookie(cookies, env.ORIGIN);
}

// The person's own settings

/** `locked`: the name is a good one, but it takes proof to change to it (`askForName`). */
export type SetNameResult =
	NameResult | { ok: false; errors: []; values: NameValues; locked: FullName };

/** Reads and stores the person's name from the setup or account form. */
export async function setName(
	db: D1Database,
	userId: number,
	input: FormData | Record<string, unknown>,
	asked?: readonly NamePart[]
): Promise<SetNameResult> {
	const result = readName(input, asked);
	if (!result.ok || (await setUserName(db, userId, result.name))) return result;
	return { ok: false, errors: [], values: result.values, locked: result.name };
}

export async function setDisplay(db: D1Database, userId: number, display: unknown) {
	if (display !== 'named' && display !== 'numbered') return false;
	await setUserDisplay(db, userId, display);
	return true;
}

/** Records the terms as accepted; the first acceptance's time is kept. */
export const acceptTerms = (db: D1Database, userId: number, now = new Date()) =>
	setTermsAccepted(db, userId, now).then(() => undefined);

export type DeleteResult = { ok: true } | Fail<'owner' | 'passkey-needed'>;

/**
 * Deletes the account as the terms describe: the address, sessions, passkeys,
 * pending links and a name that waits go; the number, the name and every contribution stay
 * (the licence cannot be withdrawn), shown by number from now on. Signing in
 * with the same address later makes a new contributor. Someone with passkeys
 * confirms one just before, so a stolen session cannot do this. The owner cannot.
 */
export async function deleteAccount(
	db: D1Database,
	env: AuthEnv & { FILES: R2Bucket },
	cookies: Cookies,
	user: SessionUser,
	now = new Date()
): Promise<DeleteResult> {
	if (user.role === 'owner') return { ok: false, code: 'owner' };
	if (
		(await countPasskeys(db, user.id)) > 0 &&
		!(await passkeyRecent(db, env, cookies, user, now))
	) {
		return { ok: false, code: 'passkey-needed' };
	}
	const [asked] = await db.batch<{ id: string }>([
		db.prepare('DELETE FROM name_requests WHERE user_id = ? RETURNING id').bind(user.id),
		db
			.prepare(
				'DELETE FROM login_tokens WHERE email = (SELECT email FROM users WHERE id = ? AND email IS NOT NULL)'
			)
			.bind(user.id),
		db.prepare("UPDATE users SET email = NULL, display = 'numbered' WHERE id = ?").bind(user.id),
		db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
		db.prepare('DELETE FROM passkeys WHERE user_id = ?').bind(user.id),
		db.prepare('DELETE FROM challenges WHERE user_id = ?').bind(user.id)
	]);
	for (const { id } of asked.results) await dropProof(env.FILES, id);
	clearSessionCookie(cookies, env.ORIGIN);
	clearChallengeCookie(cookies, env.ORIGIN);
	return { ok: true };
}

// Passkeys

/** What a passkey manager shows the passkey as: the person's name, or their number. */
function passkeyLabel(user: SessionUser): string {
	const name = user.name?.latin ?? user.name?.cyrillic ?? user.name?.bichig;
	return name ? fullName(name) : `#${user.id}`;
}

async function takeChallenge(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	userId: number,
	purpose: ChallengePurpose,
	now: Date
) {
	const id = challengeId(cookies, env.ORIGIN);
	clearChallengeCookie(cookies, env.ORIGIN);
	return isToken(id) ? consumeChallenge(db, { id, userId, purpose }, now) : null;
}

const isResponse = (value: unknown): value is { id: string } =>
	typeof value === 'object' && value !== null && typeof (value as { id?: unknown }).id === 'string';

/** The session this browser holds, if it is the person's. */
async function ownSession(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	now: Date
) {
	const token = sessionToken(cookies, env.ORIGIN);
	const session = isToken(token) ? await findSession(db, token, now) : null;
	return session && session.user_id === user.id ? session : null;
}

/**
 * Whether this session confirmed a passkey in the last few minutes
 * (`PASSKEY_CHANGE_MINUTES`), which adding or removing a passkey and deleting
 * the account need; the twelve hours editor actions allow are too long for a
 * session that may have been taken meanwhile.
 */
export async function passkeyRecent(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	now = new Date()
): Promise<boolean> {
	const session = await ownSession(db, env, cookies, user, now);
	return session !== null && isPasskeyRecent(session.passkey_at, now);
}

/**
 * Adding a passkey to an account that has one needs one of them confirmed in
 * this session just now, so a stolen session cannot add its own and pass for
 * an editor. The first passkey rests on the email sign-in alone.
 */
async function mayChangePasskeys(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	now: Date
) {
	return (
		(await countPasskeys(db, user.id)) === 0 || (await passkeyRecent(db, env, cookies, user, now))
	);
}

/** Mails the person that a passkey was added or removed. A failed notice is logged, not fatal. */
async function notify(
	db: D1Database,
	env: AuthEnv,
	user: SessionUser,
	notice: Notice,
	passkeyId: string,
	input: { locale?: string; now: Date },
	deps: Deps
) {
	const row = await db
		.prepare('SELECT email FROM users WHERE id = ?')
		.bind(user.id)
		.first<{ email: string | null }>();
	if (!row?.email) return;
	try {
		await (deps.notify ?? sendNotice)(env, {
			email: row.email,
			notice,
			locale: input.locale ?? 'mn-MN',
			key: `${notice}-${(await sha256Hex(`${user.id}:${passkeyId}`)).slice(0, 32)}`
		});
	} catch (e) {
		console.error('passkey notice failed:', mailFailure(e));
	}
}

export type Begin<T> = { ok: true; options: T } | Fail<'passkey-needed' | 'none'>;

export async function beginPasskeyRegistration(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	now = new Date()
): Promise<Begin<Awaited<ReturnType<typeof registrationOptions>>>> {
	if (!(await mayChangePasskeys(db, env, cookies, user, now))) {
		return { ok: false, code: 'passkey-needed' };
	}
	const existing = await listPasskeys(db, user.id);
	const options = await registrationOptions({
		origin: env.ORIGIN,
		user: { id: user.id, label: passkeyLabel(user) },
		existing
	});
	const id = await createChallenge(
		db,
		{ userId: user.id, challenge: options.challenge, purpose: 'register' },
		now
	);
	setChallengeCookie(cookies, id, env.ORIGIN);
	return { ok: true, options };
}

export type Finish = { ok: true; id: string } | Fail<'passkey-needed' | 'challenge' | 'invalid'>;

export async function finishPasskeyRegistration(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	input: { response: unknown; name?: unknown; locale?: string },
	now = new Date(),
	deps: Deps = {}
): Promise<Finish> {
	const challenge = await takeChallenge(db, env, cookies, user.id, 'register', now);
	if (!challenge) return { ok: false, code: 'challenge' };
	if (!(await mayChangePasskeys(db, env, cookies, user, now))) {
		return { ok: false, code: 'passkey-needed' };
	}
	if (!isResponse(input.response)) return { ok: false, code: 'invalid' };
	const passkey = await verifyRegistration({
		origin: env.ORIGIN,
		response: input.response as RegistrationResponseJSON,
		expectedChallenge: challenge
	});
	if (!passkey) return { ok: false, code: 'invalid' };
	if (!(await addPasskey(db, user.id, passkey, passkeyName(input.name), now))) {
		return { ok: false, code: 'invalid' };
	}
	await notify(db, env, user, 'passkey-added', passkey.id, { locale: input.locale, now }, deps);
	return { ok: true, id: passkey.id };
}

export async function beginPasskeyCheck(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	now = new Date()
): Promise<Begin<Awaited<ReturnType<typeof authenticationOptions>>>> {
	const passkeys = await listPasskeys(db, user.id);
	if (passkeys.length === 0) return { ok: false, code: 'none' };
	const options = await authenticationOptions({ origin: env.ORIGIN, passkeys });
	const id = await createChallenge(
		db,
		{ userId: user.id, challenge: options.challenge, purpose: 'authenticate' },
		now
	);
	setChallengeCookie(cookies, id, env.ORIGIN);
	return { ok: true, options };
}

/** Confirms one of the person's passkeys and marks this session as checked, for editor actions. */
export async function finishPasskeyCheck(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	response: unknown,
	now = new Date()
): Promise<Finish> {
	const challenge = await takeChallenge(db, env, cookies, user.id, 'authenticate', now);
	if (!challenge) return { ok: false, code: 'challenge' };
	const session = await ownSession(db, env, cookies, user, now);
	if (!session) return { ok: false, code: 'invalid' };
	if (!isResponse(response)) return { ok: false, code: 'invalid' };
	const passkey = await getPasskey(db, user.id, response.id);
	if (!passkey) return { ok: false, code: 'invalid' };
	const result = await verifyAuthentication({
		origin: env.ORIGIN,
		response: response as AuthenticationResponseJSON,
		expectedChallenge: challenge,
		passkey
	});
	if (!result || !(await usePasskey(db, user.id, passkey.id, result.counter, now))) {
		return { ok: false, code: 'invalid' };
	}
	await markSessionPasskey(db, session.id, now);
	return { ok: true, id: passkey.id };
}

/** Removes one of the person's passkeys; like adding one, it needs a passkey confirmed just now. */
export async function removePasskey(
	db: D1Database,
	env: AuthEnv,
	cookies: Cookies,
	user: SessionUser,
	id: string,
	input: { locale?: string } = {},
	now = new Date(),
	deps: Deps = {}
): Promise<{ ok: true } | Fail<'passkey-needed' | 'none'>> {
	if (!(await passkeyRecent(db, env, cookies, user, now))) {
		return { ok: false, code: 'passkey-needed' };
	}
	if (!(await deletePasskey(db, user.id, id))) return { ok: false, code: 'none' };
	await notify(db, env, user, 'passkey-removed', id, { locale: input.locale, now }, deps);
	return { ok: true };
}

export { listPasskeys, renamePasskey } from './store.ts';
