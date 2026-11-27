import type { RollbackPlan } from '../editorial/index.ts';

// A rollback runs only after its dry run was shown: the page that shows the
// plan writes its digest, signed, into the form, and the run is refused unless
// the signature holds for this person, these parameters and a recent time, and
// the plan computed again now has the same digest. The key is the session's
// own token, which only this browser and the server know, so a seal is good
// for the session it was shown in and no other.

/** How long a dry run may be looked at before it must be run again. */
export const SEAL_MINUTES = 30;

export interface SealFor {
	viewer: number;
	of: number;
	from: string;
	to: string;
}

const hex = (bytes: ArrayBuffer) =>
	[...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

const encoder = new TextEncoder();

/** The plan's fingerprint: every entry with its version and what it becomes, every skip, every suggestion. */
export async function planDigest(plan: RollbackPlan): Promise<string> {
	const canonical = JSON.stringify({
		of: plan.of,
		from: plan.from,
		to: plan.to,
		restore: plan.restore.map((r) => [r.wordId, r.version, r.events, r.created, r.doc]),
		unchanged: plan.unchanged.map((u) => [u.wordId, u.events]),
		skipped: plan.skipped.map((s) => [s.wordId, s.events, s.why, s.later]),
		suggestions: plan.suggestions,
		problems: plan.problems
	});
	return hex(await crypto.subtle.digest('SHA-256', encoder.encode(canonical)));
}

const keyOf = (secret: string) =>
	crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
		'sign'
	]);

const message = (f: SealFor, issued: number, digest: string) =>
	['rollback', f.viewer, f.of, f.from, f.to, issued, digest].join('\n');

async function sign(secret: string, text: string) {
	return hex(await crypto.subtle.sign('HMAC', await keyOf(secret), encoder.encode(text)));
}

/** Equal strings in a time that does not tell how much of them matched. */
function same(a: string, b: string) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}

/** The seal the dry run's page puts in its form: `issued.digest.signature`. */
export async function sealPlan(
	secret: string,
	f: SealFor,
	plan: RollbackPlan,
	now: Date
): Promise<string> {
	const issued = now.getTime();
	const digest = await planDigest(plan);
	return `${issued}.${digest}.${await sign(secret, message(f, issued, digest))}`;
}

export type SealCheck = { ok: true; digest: string } | { ok: false; why: 'tampered' | 'expired' };

/** Whether a submitted seal was written by this server, for this session and these parameters, lately. */
export async function openSeal(
	secret: string,
	seal: unknown,
	f: SealFor,
	now: Date
): Promise<SealCheck> {
	const m =
		typeof seal === 'string' ? /^(\d{1,15})\.([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(seal) : null;
	if (!m) return { ok: false, why: 'tampered' };
	const issued = Number(m[1]);
	const digest = m[2];
	if (!same(m[3], await sign(secret, message(f, issued, digest)))) {
		return { ok: false, why: 'tampered' };
	}
	const age = now.getTime() - issued;
	if (age < 0 || age > SEAL_MINUTES * 60 * 1000) return { ok: false, why: 'expired' };
	return { ok: true, digest };
}
