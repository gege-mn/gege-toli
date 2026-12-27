import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { abilities, type Abilities } from '#lib/server/admin/abilities.ts';
import { attempt, failure, fields } from '#lib/server/admin/forms.ts';
import { positive } from '#lib/server/params.ts';
import { allowed } from '#lib/server/guard.ts';
import { personDetail } from '#lib/server/admin/people.ts';
import { OUTCOMES, STEPS, type Outcome, type Step } from '#lib/admin/steps.ts';
import { resetPasskeys, setVerified } from '#lib/server/admin/recovery.ts';
import { acceptName, declineName } from '#lib/server/auth/name-requests.ts';
import { nameValues } from '#lib/server/auth/names.ts';
import {
	agreeRequest,
	block,
	cancelRequest,
	demote,
	EditorialError,
	openRequests,
	promote,
	setRole,
	unblock,
	type PersonResult
} from '#lib/server/editorial/index.ts';
import {
	EDITOR_MIN_DAYS_AS_REVIEWER,
	REVIEWER_MIN_ACCEPTED,
	REVIEWER_MIN_ACCEPTED_SHARE,
	REVIEWER_MIN_DAYS,
	type ContributorStats
} from '#lib/server/policy.ts';
import { bindings } from '#lib/server/platform.ts';
import { ROLES, type Role, type SessionUser } from '#lib/session.ts';
import { localizeAt } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';

const offered = (a: Abilities, step: Step): boolean => {
	switch (step) {
		case 'setRole':
			return a.setRole !== null && a.setRole.length > 0;
		case 'clearPasskeys':
		case 'verify':
		case 'unverify':
			return a[step];
		case 'acceptName':
		case 'declineName':
			return a.decideName;
		default:
			return a[step] !== null;
	}
};

const number = (event: Pick<RequestEvent, 'params'>) => {
	const n = positive((event.params as { n?: string }).n);
	if (n === null) error(404, 'No such person');
	return n;
};

export const load: PageServerLoad = async (event) => {
	const viewer = allowed(event, 'see-admin');
	const n = number(event);
	const db = bindings(event).DB;
	const now = new Date();
	const detail = await personDetail(db, n, now);
	if (!detail) error(404, 'No such person');
	const p = detail.person;
	const can = abilities(
		viewer,
		{
			id: p.id,
			role: p.role,
			blocked: p.blockedAt !== null,
			deleted: p.deleted,
			verified: p.verified !== null,
			named: p.name !== null,
			passkeys: detail.passkeys,
			asksName: detail.nameRequest !== null
		},
		detail.request,
		detail.eligibility
	);
	const asked = event.url.searchParams.get('do');
	const step = (STEPS as readonly string[]).includes(asked ?? '') ? (asked as Step) : null;
	const done = event.url.searchParams.get('done');
	return {
		detail,
		values: nameValues(p.name ?? null),
		can,
		step: step && offered(can, step) ? step : null,
		done: OUTCOMES.find((o) => o === done) ?? null,
		progress: progress(detail.promotion, now)
	};
};

const DAY = 24 * 60 * 60 * 1000;
const days = (iso: string | null, now: Date) =>
	iso ? Math.max(0, Math.floor((now.getTime() - Date.parse(iso)) / DAY)) : 0;

/** Where the person stands against each threshold of policy.ts. */
function progress(stats: ContributorStats | null, now: Date) {
	if (!stats) return null;
	return {
		accepted: { value: stats.accepted, target: REVIEWER_MIN_ACCEPTED },
		share: {
			value: stats.decided === 0 ? 0 : Math.floor((100 * stats.accepted) / stats.decided),
			target: Math.round(100 * REVIEWER_MIN_ACCEPTED_SHARE)
		},
		days: { value: days(stats.firstSuggestionAt, now), target: REVIEWER_MIN_DAYS },
		'days-as-reviewer': {
			value: days(stats.reviewerSince, now),
			target: EDITOR_MIN_DAYS_AS_REVIEWER
		},
		verified: { value: stats.verified ? 1 : 0, target: 1 }
	};
}

type Run = (
	db: D1Database,
	me: SessionUser,
	n: number,
	f: Record<string, string>,
	files: R2Bucket
) => Promise<Outcome>;

const fromResult = (r: PersonResult, applied: Outcome): Outcome =>
	r.state === 'requested' ? 'requested' : applied;

/** An action of this page: guarded, its reason required when it takes one, then back to the page. */
function act(name: Step, needsReason: boolean, run: Run) {
	return async (event: RequestEvent) => {
		// An editor or the owner, set up, with a passkey checked lately; the domain checks each
		// action against the person it is done to.
		const me = allowed(event, 'decide');
		const n = number(event);
		const f = fields(await event.request.formData());
		if (needsReason && (f.reason ?? '').trim() === '') {
			return failure(name, 'invalid', ['reason is required'], f);
		}
		const { DB, FILES } = bindings(event);
		const r = await attempt(name, f, () => run(DB, me, n, f, FILES));
		if (!r.ok) return r.failure;
		redirect(303, localizeAt(event.url, `/admin/people/${n}?done=${r.value}`));
	};
}

const lower = (to: string | undefined) =>
	to === 'contributor' || to === 'reviewer' ? to : undefined;
const role = (to: string | undefined) =>
	(ROLES as readonly string[]).includes(to ?? '') ? (to as Role) : ('' as Role);
/** The open request the form names, if it is about this person. */
async function request(db: D1Database, n: number, f: Record<string, string>) {
	const id = positive(f.request);
	const open = (await openRequests(db)).find((r) => r.id === id);
	if (!open || open.subject !== n) throw new EditorialError('state', ['that request is closed']);
	return open.id;
}

export const actions: Actions = {
	promote: act('promote', true, async (db, me, n, f) =>
		fromResult(await promote(db, me, n, { reason: f.reason }), 'promoted')
	),
	demote: act('demote', true, async (db, me, n, f) =>
		fromResult(await demote(db, me, n, { to: lower(f.to), reason: f.reason }), 'demoted')
	),
	block: act('block', true, async (db, me, n, f) =>
		fromResult(await block(db, me, n, { reason: f.reason }), 'blocked')
	),
	unblock: act('unblock', true, async (db, me, n, f) =>
		fromResult(await unblock(db, me, n, { reason: f.reason }), 'unblocked')
	),
	setRole: act('setRole', true, async (db, me, n, f) =>
		fromResult(await setRole(db, me, n, { to: role(f.to), reason: f.reason }), 'role-set')
	),
	// Agreeing carries out the request with the reason it was asked for.
	agree: act('agree', false, async (db, me, n, f) => {
		await agreeRequest(db, me, await request(db, n, f));
		return 'agreed';
	}),
	cancel: act('cancel', false, async (db, me, n, f) => {
		await cancelRequest(db, me, await request(db, n, f));
		return 'cancelled';
	}),
	clearPasskeys: act('clearPasskeys', true, async (db, me, n, f) => {
		await resetPasskeys(db, me, n, { reason: f.reason });
		return 'passkeys-cleared';
	}),
	verify: act('verify', false, async (db, me, n, f) => {
		await setVerified(db, me, n, f.name ?? '');
		return 'verified';
	}),
	unverify: act('unverify', false, async (db, me, n) => {
		await setVerified(db, me, n, null);
		return 'unverified';
	}),
	acceptName: act('acceptName', false, async (db, me, n, f, files) => {
		await acceptName(db, files, me, n, f.request ?? '');
		return 'name-changed';
	}),
	declineName: act('declineName', true, async (db, me, n, f, files) => {
		await declineName(db, files, me, n, f.request ?? '', { reason: f.reason });
		return 'cancelled';
	})
};
