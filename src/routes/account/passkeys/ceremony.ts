import { json, type RequestEvent } from '@sveltejs/kit';
import { isJsonFromSite } from '#lib/server/auth/csrf.ts';
import { bindings } from '#lib/server/platform.ts';
import type { SessionUser } from '#lib/session.ts';

type Step = { step: 'begin' } | { step: 'finish'; response: unknown; name?: unknown };

/**
 * What the two passkey endpoints share: JSON from this site only (SvelteKit's
 * origin check covers form posts, not `fetch`), a signed-in person, and a
 * body that says which step of the ceremony it is.
 */
export async function ceremony(
	event: RequestEvent,
	run: (input: { db: D1Database; env: Env; user: SessionUser; body: Step }) => Promise<{
		ok: boolean;
	}>
): Promise<Response> {
	const env = bindings(event);
	if (!isJsonFromSite(event.request, env.ORIGIN)) {
		return json({ ok: false, code: 'origin' }, { status: 403 });
	}
	const user = event.locals.user;
	if (!user) return json({ ok: false, code: 'signed-out' }, { status: 401 });
	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		body = null;
	}
	const step = (body as { step?: unknown } | null)?.step;
	if (step !== 'begin' && step !== 'finish') {
		return json({ ok: false, code: 'invalid' }, { status: 400 });
	}
	const result = await run({ db: env.DB, env, user, body: body as Step });
	return json(result, {
		status: result.ok ? 200 : 400,
		headers: { 'cache-control': 'no-store' }
	});
}
