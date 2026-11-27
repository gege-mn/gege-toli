// The words the admin pages give each role, threshold, refusal and outcome.

import { m } from '#lib/paraglide/messages.js';
import type { Role } from '#lib/session.ts';
import type { Message } from '#lib/ui/words.ts';

export const ROLE: Record<Role, Message> = {
	contributor: m.admin_roleContributor,
	reviewer: m.admin_roleReviewer,
	editor: m.admin_roleEditor,
	owner: m.admin_roleOwner
};

export const ROLE_TONE: Record<Role, 'neutral' | 'info' | 'accent' | 'ok'> = {
	contributor: 'neutral',
	reviewer: 'info',
	editor: 'accent',
	owner: 'ok'
};

/** The thresholds of policy.ts, as `eligibility()` names them. */
export const THRESHOLD = {
	accepted: m.admin_thresholdAccepted,
	share: m.admin_thresholdShare,
	days: m.admin_thresholdDays,
	'days-as-reviewer': m.admin_thresholdDaysAsReviewer,
	verified: m.admin_thresholdVerified
} as const satisfies Record<string, Message>;

export type Threshold = keyof typeof THRESHOLD;

export const THRESHOLDS_FOR: Record<'reviewer' | 'editor', Threshold[]> = {
	reviewer: ['accepted', 'share', 'days'],
	editor: ['days-as-reviewer', 'verified']
};

/** The editorial domain's refusals. */
export const REFUSAL = {
	forbidden: m.admin_errorForbidden,
	'not-found': m.admin_errorNotFound,
	invalid: m.admin_errorInvalid,
	state: m.admin_errorState,
	stale: m.admin_errorStale,
	unchanged: m.admin_errorUnchanged,
	duplicate: m.admin_errorDuplicate,
	'same-editor': m.admin_errorSameEditor,
	'too-large': m.admin_errorTooLarge,
	limited: m.admin_errorLimited,
	tampered: m.admin_errorTampered,
	expired: m.admin_errorExpired,
	outdated: m.admin_errorOutdated
} as const satisfies Record<string, Message>;

export type RefusalCode = keyof typeof REFUSAL;

/** What a request that waits for a second editor asks for. */
export const REQUEST = {
	'make-editor': m.admin_requestMakeEditor,
	demote: m.admin_requestDemote,
	block: m.admin_requestBlock,
	unblock: m.admin_requestUnblock
} as const satisfies Record<string, Message>;
