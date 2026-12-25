import { describe, expect, it } from 'vitest';
import { ROLES, type Role, type SessionUser } from '../session.ts';
import {
	ACTIONS,
	PASSKEY_FRESH_HOURS,
	can,
	eligibility,
	isPasskeyFresh,
	needsSecondEditor,
	personNeedsSecondEditor,
	type Action,
	type ContributorStats
} from './policy.ts';

const ME = 7;
const OTHER = 9;

const user = (role: Role, ready = true, passkeyFresh = true): SessionUser => ({
	id: ME,
	role,
	name: null,
	display: 'named',
	ready,
	passkeyFresh
});

const ALL: Role[] = ['contributor', 'reviewer', 'editor', 'owner'];
const REVIEWER_UP: Role[] = ['reviewer', 'editor', 'owner'];
const EDITOR_UP: Role[] = ['editor', 'owner'];

// Written out from the role table in docs/architecture.md, not from policy.ts.
const TABLE: Record<Action, { roles: Role[]; write: boolean; passkey: boolean }> = {
	suggest: { roles: ALL, write: true, passkey: false },
	vote: { roles: ALL, write: true, passkey: false },
	comment: { roles: ALL, write: true, passkey: false },
	'withdraw-own': { roles: ALL, write: true, passkey: false },
	'see-queue': { roles: REVIEWER_UP, write: false, passkey: false },
	'mark-proposed': { roles: REVIEWER_UP, write: true, passkey: false },
	'reject-spam': { roles: REVIEWER_UP, write: true, passkey: false },
	'hide-comment': { roles: REVIEWER_UP, write: true, passkey: false },
	'see-admin': { roles: EDITOR_UP, write: false, passkey: false },
	decide: { roles: EDITOR_UP, write: true, passkey: true },
	'edit-entry': { roles: EDITOR_UP, write: true, passkey: true },
	'split-entry': { roles: EDITOR_UP, write: true, passkey: true },
	second: { roles: EDITOR_UP, write: true, passkey: true },
	rollback: { roles: EDITOR_UP, write: true, passkey: true },
	'promote-reviewer': { roles: EDITOR_UP, write: true, passkey: true },
	'make-editor': { roles: EDITOR_UP, write: true, passkey: true },
	demote: { roles: EDITOR_UP, write: true, passkey: true },
	block: { roles: EDITOR_UP, write: true, passkey: true },
	'set-role': { roles: ['owner'], write: true, passkey: true }
};

// A context in which the action is allowed to anyone of a high enough role.
const ALLOWING: Partial<Record<Action, object>> = {
	'withdraw-own': { owner: ME },
	'mark-proposed': { owner: OTHER },
	second: { first: OTHER },
	'promote-reviewer': { subject: { id: OTHER, role: 'contributor' } },
	'make-editor': { subject: { id: OTHER, role: 'reviewer' } },
	demote: { subject: { id: OTHER, role: 'reviewer' } },
	block: { subject: { id: OTHER, role: 'contributor' } },
	'set-role': { subject: { id: OTHER, role: 'editor' } }
};

const check = (u: SessionUser | null, action: Action, context?: object) =>
	(can as (u: SessionUser | null, a: Action, c?: object) => boolean)(u, action, context);

describe('can', () => {
	it('knows every action in the table', () => {
		expect([...ACTIONS].sort()).toEqual(Object.keys(TABLE).sort());
	});

	const cases = ACTIONS.flatMap((action) =>
		ROLES.flatMap((role) =>
			[true, false].flatMap((ready) =>
				[true, false].map((passkey) => ({ action, role, ready, passkey }))
			)
		)
	);

	it.each(cases)(
		'$role, ready $ready, passkey $passkey: $action',
		({ action, role, ready, passkey }) => {
			const rule = TABLE[action];
			const expected =
				rule.roles.includes(role) && (ready || !rule.write) && (passkey || !rule.passkey);
			expect(check(user(role, ready, passkey), action, ALLOWING[action])).toBe(expected);
		}
	);

	it('lets nobody do anything signed out', () => {
		for (const action of ACTIONS) expect(check(null, action, ALLOWING[action])).toBe(false);
	});

	it('refuses an action on a suggestion or a person without saying which', () => {
		for (const action of Object.keys(ALLOWING) as Action[]) {
			expect(check(user('owner'), action)).toBe(false);
		}
	});

	it('withdraws only your own suggestion', () => {
		expect(can(user('contributor'), 'withdraw-own', { owner: ME })).toBe(true);
		expect(can(user('owner'), 'withdraw-own', { owner: OTHER })).toBe(false);
	});

	it('marks proposed only someone else’s suggestion', () => {
		expect(can(user('reviewer'), 'mark-proposed', { owner: OTHER })).toBe(true);
		expect(can(user('reviewer'), 'mark-proposed', { owner: ME })).toBe(false);
	});

	it('seconds only another editor’s change', () => {
		expect(can(user('editor'), 'second', { first: OTHER })).toBe(true);
		expect(can(user('editor'), 'second', { first: ME })).toBe(false);
	});

	describe('actions on people', () => {
		const on = (action: Action, role: Role, id = OTHER, actor: Role = 'editor') =>
			check(user(actor), action, { subject: { id, role } });

		it('never act on yourself or on the owner', () => {
			for (const action of ['promote-reviewer', 'make-editor', 'demote', 'block', 'set-role']) {
				expect(on(action as Action, 'contributor', ME, 'owner')).toBe(false);
				expect(on(action as Action, 'owner', OTHER, 'owner')).toBe(false);
			}
		});

		it('promote a contributor to reviewer, and a reviewer to editor', () => {
			expect(on('promote-reviewer', 'contributor')).toBe(true);
			expect(on('promote-reviewer', 'reviewer')).toBe(false);
			expect(on('promote-reviewer', 'editor')).toBe(false);
			expect(on('make-editor', 'reviewer')).toBe(true);
			expect(on('make-editor', 'contributor')).toBe(false);
			expect(on('make-editor', 'editor')).toBe(false);
		});

		it('demote a reviewer or an editor, and block anyone but the owner', () => {
			expect(on('demote', 'contributor')).toBe(false);
			expect(on('demote', 'reviewer')).toBe(true);
			expect(on('demote', 'editor')).toBe(true);
			for (const role of ['contributor', 'reviewer', 'editor'] as Role[]) {
				expect(on('block', role)).toBe(true);
			}
		});

		it('set any role only as the owner', () => {
			expect(on('set-role', 'contributor', OTHER, 'owner')).toBe(true);
			expect(on('set-role', 'contributor', OTHER, 'editor')).toBe(false);
		});
	});
});

describe('second editors', () => {
	it('are needed to change what another editor confirmed, unless the owner does it', () => {
		const editor = { id: ME, role: 'editor' } as const;
		const by = (...ids: number[]) => ({
			status: 'checked' as const,
			reviews: ids.map((by) => ({ by, date: '2026-12-01', basis: 'reviewed' as const }))
		});
		expect(needsSecondEditor(by(OTHER), editor)).toBe(true);
		expect(needsSecondEditor(by(ME, OTHER), editor)).toBe(true);
		expect(needsSecondEditor(by(ME), editor)).toBe(false);
		expect(needsSecondEditor({ status: 'unchecked' }, editor)).toBe(false);
		expect(needsSecondEditor({ ...by(OTHER), status: 'rejected' }, editor)).toBe(false);
		expect(needsSecondEditor(by(OTHER), { id: ME, role: 'owner' })).toBe(false);
	});

	it('are needed to make an editor, or to demote or block one', () => {
		const editor = { role: 'editor' } as const;
		const owner = { role: 'owner' } as const;
		expect(personNeedsSecondEditor('make-editor', { id: OTHER, role: 'reviewer' }, editor)).toBe(
			true
		);
		expect(personNeedsSecondEditor('demote', { id: OTHER, role: 'editor' }, editor)).toBe(true);
		expect(personNeedsSecondEditor('block', { id: OTHER, role: 'editor' }, editor)).toBe(true);
		expect(personNeedsSecondEditor('demote', { id: OTHER, role: 'reviewer' }, editor)).toBe(false);
		expect(personNeedsSecondEditor('block', { id: OTHER, role: 'contributor' }, editor)).toBe(
			false
		);
		expect(personNeedsSecondEditor('make-editor', { id: OTHER, role: 'reviewer' }, owner)).toBe(
			false
		);
		expect(personNeedsSecondEditor('block', { id: OTHER, role: 'editor' }, owner)).toBe(false);
	});
});

describe('isPasskeyFresh', () => {
	const now = new Date('2026-11-28T12:00:00.000Z');
	const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
	const HOUR = 60 * 60 * 1000;

	it('holds for 12 hours after the check', () => {
		expect(PASSKEY_FRESH_HOURS).toBe(12);
		expect(isPasskeyFresh(ago(0), now)).toBe(true);
		expect(isPasskeyFresh(ago(12 * HOUR - 1), now)).toBe(true);
		expect(isPasskeyFresh(ago(12 * HOUR), now)).toBe(false);
	});

	it('does not hold without a check, or for one in the future or unreadable', () => {
		expect(isPasskeyFresh(null, now)).toBe(false);
		expect(isPasskeyFresh(undefined, now)).toBe(false);
		expect(isPasskeyFresh(ago(-HOUR), now)).toBe(false);
		expect(isPasskeyFresh('yesterday', now)).toBe(false);
	});
});

const unmet = (e: ReturnType<typeof eligibility>) => ('unmet' in e ? e.unmet : null);

describe('eligibility', () => {
	const now = new Date('2026-11-28T00:00:00.000Z');
	const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();
	const contributor: ContributorStats = {
		role: 'contributor',
		accepted: 50,
		decided: 55,
		firstSuggestionAt: daysAgo(30),
		reviewerSince: null,
		verified: false
	};

	it('makes a contributor a reviewer at 50 accepted, 90 % of decided, 30 days', () => {
		expect(eligibility(contributor, now)).toEqual({ next: 'reviewer', eligible: true, unmet: [] });
	});

	it('names each threshold not yet met', () => {
		expect(eligibility({ ...contributor, accepted: 49, decided: 49 }, now)).toEqual({
			next: 'reviewer',
			eligible: false,
			unmet: ['accepted']
		});
		expect(unmet(eligibility({ ...contributor, decided: 56 }, now))).toEqual(['share']);
		expect(unmet(eligibility({ ...contributor, firstSuggestionAt: daysAgo(29.9) }, now))).toEqual([
			'days'
		]);
		expect(
			unmet(eligibility({ ...contributor, accepted: 0, decided: 0, firstSuggestionAt: null }, now))
		).toEqual(['accepted', 'share', 'days']);
	});

	it('makes a reviewer an editor after 180 days as reviewer and a checked legal name', () => {
		const reviewer: ContributorStats = {
			...contributor,
			role: 'reviewer',
			reviewerSince: daysAgo(180),
			verified: true
		};
		expect(eligibility(reviewer, now)).toEqual({ next: 'editor', eligible: true, unmet: [] });
		expect(
			unmet(eligibility({ ...reviewer, reviewerSince: daysAgo(179), verified: false }, now))
		).toEqual(['days-as-reviewer', 'verified']);
	});

	it('has nothing further for editors and the owner', () => {
		expect(eligibility({ ...contributor, role: 'editor' }, now)).toEqual({ next: null });
		expect(eligibility({ ...contributor, role: 'owner' }, now)).toEqual({ next: null });
	});
});
