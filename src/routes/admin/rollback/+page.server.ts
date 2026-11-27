import { redirect, type RequestEvent } from '@sveltejs/kit';
import { isReasonCode } from '#lib/content/reasons.ts';
import { sessionToken } from '#lib/server/auth/cookies.ts';
import { attempt, failure, fields, positive, utcTime } from '#lib/server/admin/forms.ts';
import { allowed, freshPasskey, ready } from '#lib/server/guard.ts';
import { getPerson, namesOf, type Name } from '#lib/server/admin/people.ts';
import {
	rollbackDone,
	viewPlan,
	type PlanView,
	type RollbackDone
} from '#lib/server/admin/rollback.ts';
import { openSeal, planDigest, sealPlan } from '#lib/server/admin/seal.ts';
import { EditorialError, planRollback, rollback } from '#lib/server/editorial/index.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Role } from '#lib/session.ts';
import { localeOfPath, localize } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';

const HOUR = 60 * 60 * 1000;

/** The session's own token signs the plan; without one there is no one to show it to. */
const secretOf = (event: Pick<RequestEvent, 'cookies' | 'platform'>) =>
	sessionToken(event.cookies, bindings(event).ORIGIN) ?? '';

const minute = (ms: number) => new Date(Math.ceil(ms / 60000) * 60000).toISOString();

interface Shown {
	done: RollbackDone | null;
	/** The form, filled with what was asked, or the last day by default. */
	ask: { of: string; from: string; to: string };
	names: Record<number, Name>;
	subject: { id: number; role: Role; name: Name } | null;
	plan: { of: number; from: string; to: string; seal: string; view: PlanView } | null;
	/** Fields that could not be read. */
	invalid: string[];
	/** The dry run waits for a fresh passkey. */
	locked: boolean;
	refused: { code: string; problems: string[] } | null;
}

export const load: PageServerLoad = async (event): Promise<Shown> => {
	const viewer = allowed(event, 'see-admin');
	const db = bindings(event).DB;
	const q = event.url.searchParams;
	const now = Date.now();
	const of = positive(q.get('of'));
	const from = utcTime(q.get('from'));
	const to = utcTime(q.get('to'));
	const shown: Shown = {
		done: null,
		ask: {
			of: of === null ? (q.get('of') ?? '').slice(0, 12) : String(of),
			from: from ?? minute(now - 24 * HOUR),
			to: to ?? minute(now)
		},
		names: {},
		subject: null,
		plan: null,
		invalid: [],
		locked: false,
		refused: null
	};

	const doneId = positive(q.get('done'));
	if (doneId !== null) {
		shown.done = await rollbackDone(db, doneId);
		if (shown.done) {
			shown.names = await namesOf(db, [shown.done.of, shown.done.actor]);
			return shown;
		}
	}

	if (!q.has('of') && !q.has('from') && !q.has('to')) return shown;
	if (of === null) shown.invalid.push('of');
	if (q.has('from') && from === null) shown.invalid.push('from');
	if (q.has('to') && to === null) shown.invalid.push('to');
	if (shown.invalid.length > 0) return shown;
	// The dry run is an editor action too: it is shown only with a fresh passkey.
	if (!viewer.passkeyFresh || !viewer.ready) {
		shown.locked = true;
		return shown;
	}

	const subject = await getPerson(db, of!);
	if (subject) shown.subject = { id: subject.id, role: subject.role, name: subject.name };
	try {
		const plan = await planRollback(db, viewer, {
			of: of!,
			from: shown.ask.from,
			to: shown.ask.to,
			reason: ''
		});
		const seal = await sealPlan(
			secretOf(event),
			{ viewer: viewer.id, of: plan.of, from: plan.from, to: plan.to },
			plan,
			new Date()
		);
		shown.names = await namesOf(db, [plan.of]);
		shown.plan = {
			of: plan.of,
			from: plan.from,
			to: plan.to,
			seal,
			view: await viewPlan(db, plan)
		};
	} catch (e) {
		if (!(e instanceof EditorialError)) throw e;
		shown.refused = { code: e.code, problems: e.problems };
	}
	return shown;
};

export const actions: Actions = {
	run: async (event) => {
		// Every admin action: an editor or the owner, set up, with a passkey checked lately.
		allowed(event, 'see-admin');
		ready(event);
		const me = freshPasskey(event);
		const db = bindings(event).DB;
		const f = fields(await event.request.formData());
		const of = positive(f.of);
		const from = utcTime(f.from);
		const to = utcTime(f.to);
		if (of === null || from === null || to === null) return failure('run', 'tampered', [], f);
		if ((f.reason ?? '').trim() === '') {
			return failure('run', 'invalid', ['reason is required'], f);
		}
		const code = f.code || 'other';
		if (!isReasonCode(code)) return failure('run', 'invalid', ['unknown reason code'], f);

		const check = await openSeal(
			secretOf(event),
			f.seal,
			{ viewer: me.id, of, from, to },
			new Date()
		);
		if (!check.ok) return failure('run', check.why, [], f);

		const input = { of, from, to, reason: f.reason, code };
		const ran = await attempt('run', f, async () => {
			// What runs is what was shown: the plan is computed again and must be the same.
			const now = await planRollback(db, me, input);
			if ((await planDigest(now)) !== check.digest) return null;
			return rollback(db, me, input);
		});
		if (!ran.ok) return ran.failure;
		if (ran.value === null) return failure('run', 'outdated', [], f);
		redirect(
			303,
			localize(`/admin/rollback?done=${ran.value.event.id}`, localeOfPath(event.url.pathname))
		);
	}
};
