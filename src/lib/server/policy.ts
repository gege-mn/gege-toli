import { atLeast, type Role, type SessionUser } from '../session.ts';
import type { Word } from '../words.ts';

export const PASSKEY_FRESH_HOURS = 12;

export const REVIEWER_MIN_ACCEPTED = 50;
export const REVIEWER_MIN_ACCEPTED_SHARE = 0.9;
export const REVIEWER_MIN_DAYS = 30;
export const EDITOR_MIN_DAYS_AS_REVIEWER = 180;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * Adding or removing a passkey, and deleting the account, need a check this recent: a session
 * taken while its check is still fresh for editor actions must not add a passkey of its own.
 */
export const PASSKEY_CHANGE_MINUTES = 5;

const checkedWithin = (passkeyAt: string | null | undefined, now: Date, ms: number) => {
	if (!passkeyAt) return false;
	const at = Date.parse(passkeyAt);
	if (Number.isNaN(at)) return false;
	const age = now.getTime() - at;
	return age >= 0 && age < ms;
};

/** Whether a passkey checked at `passkeyAt` still lets the session take editor actions at `now`. */
export const isPasskeyFresh = (passkeyAt: string | null | undefined, now: Date) =>
	checkedWithin(passkeyAt, now, PASSKEY_FRESH_HOURS * HOUR);

/** Whether a passkey checked at `passkeyAt` lets the session change its passkeys at `now`. */
export const isPasskeyRecent = (passkeyAt: string | null | undefined, now: Date) =>
	checkedWithin(passkeyAt, now, PASSKEY_CHANGE_MINUTES * 60 * 1000);

/** Who may do each thing, by the least role that may, and what else it needs. */
const RULES = {
	suggest: { min: 'contributor', write: true, passkey: false },
	vote: { min: 'contributor', write: true, passkey: false },
	comment: { min: 'contributor', write: true, passkey: false },
	'withdraw-own': { min: 'contributor', write: true, passkey: false },
	'see-queue': { min: 'reviewer', write: false, passkey: false },
	'mark-proposed': { min: 'reviewer', write: true, passkey: false },
	'reject-spam': { min: 'reviewer', write: true, passkey: false },
	'hide-comment': { min: 'reviewer', write: true, passkey: false },
	'see-admin': { min: 'editor', write: false, passkey: false },
	decide: { min: 'editor', write: true, passkey: true },
	'edit-entry': { min: 'editor', write: true, passkey: true },
	'split-entry': { min: 'editor', write: true, passkey: true },
	second: { min: 'editor', write: true, passkey: true },
	rollback: { min: 'editor', write: true, passkey: true },
	'promote-reviewer': { min: 'editor', write: true, passkey: true },
	'make-editor': { min: 'editor', write: true, passkey: true },
	demote: { min: 'editor', write: true, passkey: true },
	block: { min: 'editor', write: true, passkey: true },
	'set-role': { min: 'owner', write: true, passkey: true }
} as const satisfies Record<string, { min: Role; write: boolean; passkey: boolean }>;

export type Action = keyof typeof RULES;
export const ACTIONS = Object.keys(RULES) as Action[];

export interface Person {
	id: number;
	role: Role;
}

/** What an action is done to, where who may do it depends on that. */
export interface Contexts {
	/** `owner`: who opened the suggestion. */
	'withdraw-own': { owner: number };
	'mark-proposed': { owner: number };
	/** `first`: the editor whose decision or edit is waiting for a second. */
	second: { first: number };
	'promote-reviewer': { subject: Person };
	'make-editor': { subject: Person };
	demote: { subject: Person };
	block: { subject: Person };
	'set-role': { subject: Person };
}

const contextShape: Record<keyof Contexts, true> = {
	'withdraw-own': true,
	'mark-proposed': true,
	second: true,
	'promote-reviewer': true,
	'make-editor': true,
	demote: true,
	block: true,
	'set-role': true
};

type ContextArg<A extends Action> = A extends keyof Contexts ? [context: Contexts[A]] : [];

export const minRole = (action: Action): Role => RULES[action].min;
/** Changes something, so it needs a name and the terms accepted (`ready`). */
export const isWrite = (action: Action): boolean => RULES[action].write;
/** An editor action: it needs a passkey checked in the last 12 hours. */
export const needsPasskey = (action: Action): boolean => RULES[action].passkey;

function contextAllows(user: SessionUser, action: Action, context: unknown): boolean {
	switch (action) {
		case 'withdraw-own':
			return (context as Contexts['withdraw-own']).owner === user.id;
		case 'mark-proposed':
			// Marking proposed is a reviewer's endorsement; one's own would be no endorsement.
			return (context as Contexts['mark-proposed']).owner !== user.id;
		case 'second':
			return (context as Contexts['second']).first !== user.id;
		case 'promote-reviewer':
		case 'make-editor':
		case 'demote':
		case 'block':
		case 'set-role': {
			const { subject } = context as { subject: Person };
			if (subject.id === user.id || subject.role === 'owner') return false;
			if (action === 'promote-reviewer') return subject.role === 'contributor';
			if (action === 'make-editor') return subject.role === 'reviewer';
			if (action === 'demote') return subject.role === 'reviewer' || subject.role === 'editor';
			return true;
		}
		default:
			return true;
	}
}

/**
 * Whether `user` may take `action`. Actions on a suggestion or a person take
 * what they act on; the editorial domain still checks the thing's own state
 * (only an open suggestion can be withdrawn, and so on).
 */
export function can<A extends Action>(
	user: SessionUser | null,
	action: A,
	...[context]: ContextArg<A>
): boolean {
	if (!user) return false;
	const rule = RULES[action];
	if (!atLeast(user.role, rule.min)) return false;
	if (rule.write && !user.ready) return false;
	if (rule.passkey && !user.passkeyFresh) return false;
	if (action in contextShape && context === undefined) return false;
	return contextAllows(user, action, context);
}

/**
 * A change to an entry by `actor` waits for a second editor: someone else has confirmed it as it
 * stands, and the actor is not the owner.
 */
export const needsSecondEditor = (
	entry: Pick<Word, 'status' | 'reviews'>,
	actor: Pick<SessionUser, 'id' | 'role'>
): boolean => actor.role !== 'owner' && confirmedByOthers(entry, actor);

/** Whether an editor other than `actor` has confirmed the entry as it stands. */
export const confirmedByOthers = (
	entry: Pick<Word, 'status' | 'reviews'>,
	actor: Pick<SessionUser, 'id'>
): boolean =>
	entry.status !== 'rejected' && (entry.reviews ?? []).some(({ by }) => by !== actor.id);

/**
 * Whether an action on a person by `actor` waits for a second editor: making
 * an editor, and demoting or blocking one, so that no single editor can take
 * the others' places. The owner acts alone.
 */
export function personNeedsSecondEditor(
	action: 'make-editor' | 'demote' | 'block',
	subject: Person,
	actor: Pick<SessionUser, 'role'>
): boolean {
	if (actor.role === 'owner') return false;
	return action === 'make-editor' || subject.role === 'editor';
}

export interface ContributorStats {
	role: Role;
	/** Their suggestions that were accepted. */
	accepted: number;
	/** Their suggestions that were accepted or rejected; withdrawn and open ones do not count. */
	decided: number;
	/** When they opened their first suggestion, ISO 8601. */
	firstSuggestionAt: string | null;
	/** When they last became a reviewer, ISO 8601. */
	reviewerSince: string | null;
	/** An editor has checked their legal name. */
	verified: boolean;
}

export type Unmet = 'accepted' | 'share' | 'days' | 'days-as-reviewer' | 'verified';

export type Eligibility =
	{ next: null } | { next: 'reviewer' | 'editor'; eligible: boolean; unmet: Unmet[] };

const daysSince = (iso: string | null, now: Date) => {
	const at = iso ? Date.parse(iso) : NaN;
	return Number.isNaN(at) ? -Infinity : (now.getTime() - at) / DAY;
};

/** The next role a person could be promoted to, and which thresholds they have not yet met. */
export function eligibility(stats: ContributorStats, now: Date): Eligibility {
	const unmet: Unmet[] = [];
	if (stats.role === 'contributor') {
		if (stats.accepted < REVIEWER_MIN_ACCEPTED) unmet.push('accepted');
		if (stats.decided === 0 || stats.accepted / stats.decided < REVIEWER_MIN_ACCEPTED_SHARE) {
			unmet.push('share');
		}
		if (daysSince(stats.firstSuggestionAt, now) < REVIEWER_MIN_DAYS) unmet.push('days');
		return { next: 'reviewer', eligible: unmet.length === 0, unmet };
	}
	if (stats.role === 'reviewer') {
		if (daysSince(stats.reviewerSince, now) < EDITOR_MIN_DAYS_AS_REVIEWER) {
			unmet.push('days-as-reviewer');
		}
		if (!stats.verified) unmet.push('verified');
		return { next: 'editor', eligible: unmet.length === 0, unmet };
	}
	return { next: null };
}
