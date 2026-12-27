// The steps of a person's admin page: each action's button opens its
// confirmation (`?do=`), and a done action comes back with what it did (`?done=`).

export const STEPS = [
	'promote',
	'demote',
	'block',
	'unblock',
	'setRole',
	'agree',
	'cancel',
	'clearPasskeys',
	'verify',
	'unverify',
	'acceptName',
	'declineName'
] as const;
export type Step = (typeof STEPS)[number];

export const OUTCOMES = [
	'promoted',
	'requested',
	'demoted',
	'blocked',
	'unblocked',
	'role-set',
	'agreed',
	'cancelled',
	'passkeys-cleared',
	'verified',
	'unverified',
	'name-changed'
] as const;
export type Outcome = (typeof OUTCOMES)[number];
