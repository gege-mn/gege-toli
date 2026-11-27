import type { Contributor } from './contributors.ts';

export const ROLES = ['contributor', 'reviewer', 'editor', 'owner'] as const;
export type Role = (typeof ROLES)[number];

/** The signed-in person, as pages see them (`locals.user`, layout data). Never their email. */
export interface SessionUser {
	id: number;
	role: Role;
	name: Contributor['name'] | null;
	display: 'named' | 'numbered';
	/** Has set a name and accepted the terms. */
	ready: boolean;
	/** A passkey was checked in this session within the last 12 hours. */
	passkeyFresh: boolean;
}
