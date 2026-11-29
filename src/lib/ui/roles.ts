import type { Role } from '#lib/session.ts';

/** A role's badge, the same colour wherever the role is shown. */
export const ROLE_TONE: Record<Role, 'neutral' | 'info' | 'accent' | 'ok'> = {
	contributor: 'neutral',
	reviewer: 'info',
	editor: 'accent',
	owner: 'ok'
};
