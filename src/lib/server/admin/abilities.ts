import { rank, type Role, type SessionUser } from '../../session.ts';
import type { RoleRequest } from '../editorial/index.ts';
import { can, personNeedsSecondEditor, type Eligibility, type Unmet } from '../policy.ts';

/** `direct`: done at once; `request`: asks for a second editor, and nothing changes yet. */
export type Mode = 'direct' | 'request';

export interface Subject {
	id: number;
	role: Role;
	blocked: boolean;
	deleted: boolean;
	verified: boolean;
	/** They have given a name. */
	named: boolean;
	passkeys: number;
	/** They ask for another name, with proof. */
	asksName: boolean;
}

export interface Abilities {
	promote: { to: 'reviewer' | 'editor'; mode: Mode; eligible: boolean; unmet: Unmet[] } | null;
	demote: { to: ('contributor' | 'reviewer')[]; mode: Mode } | null;
	block: { mode: Mode } | null;
	unblock: { mode: Mode } | null;
	/** The owner's: any of these roles, alone. */
	setRole: Role[] | null;
	/** The open request, when this editor may agree to it as the second. */
	agree: RoleRequest | null;
	/** The open request, when this editor may withdraw it (`own`) or decline it. */
	cancel: { request: RoleRequest; own: boolean } | null;
	clearPasskeys: boolean;
	verify: boolean;
	unverify: boolean;
	/** Accept or decline the name they ask for. */
	decideName: boolean;
	rollback: boolean;
}

export const NONE: Abilities = {
	promote: null,
	demote: null,
	block: null,
	unblock: null,
	setRole: null,
	agree: null,
	cancel: null,
	clearPasskeys: false,
	verify: false,
	unverify: false,
	decideName: false,
	rollback: false
};

const SETTABLE: readonly Role[] = ['contributor', 'reviewer', 'editor'];
const LOWER = ['contributor', 'reviewer'] as const;

/**
 * Only the owner clears an editor's passkeys: an editor's account recovered by
 * email alone is an editor's powers on the strength of an inbox.
 */
export const mayClearPasskeys = (me: SessionUser, subject: Pick<Subject, 'id' | 'role'>) =>
	can(me, 'block', { subject }) && (subject.role !== 'editor' || me.role === 'owner');

/**
 * What `viewer` may do to `subject` from their page, as the editorial domain
 * would allow it with a fresh passkey: the page shows these, and asks for the
 * passkey check before any is taken. The domain checks each again.
 */
export function abilities(
	viewer: SessionUser,
	subject: Subject,
	request: RoleRequest | null,
	eligibility: Eligibility
): Abilities {
	const me = { ...viewer, passkeyFresh: true };
	const ctx = { subject: { id: subject.id, role: subject.role } };
	if (subject.id === me.id || subject.role === 'owner' || subject.deleted || !me.ready) return NONE;
	const owner = me.role === 'owner';
	const out: Abilities = { ...NONE, rollback: can(me, 'rollback') };

	// A request that waits blocks every other request about the person until it is closed.
	const requestOk = request === null;
	const mode = (second: boolean): Mode => (second ? 'request' : 'direct');

	if (request) {
		out.cancel = can(me, 'decide') ? { request, own: request.firstBy === me.id } : null;
		out.agree =
			request.firstBy !== me.id &&
			can(me, 'second', { first: request.firstBy }) &&
			request.fromRole === subject.role
				? request
				: null;
	}

	if (!subject.blocked) {
		const next =
			subject.role === 'contributor' ? 'reviewer' : subject.role === 'reviewer' ? 'editor' : null;
		if (next) {
			const action = next === 'editor' ? 'make-editor' : 'promote-reviewer';
			const m = mode(next === 'editor' && personNeedsSecondEditor('make-editor', ctx.subject, me));
			if (can(me, action, ctx) && (m === 'direct' || requestOk)) {
				const e = eligibility.next === next ? eligibility : null;
				const unmet = owner ? [] : (e?.unmet ?? []);
				out.promote = { to: next, mode: m, eligible: owner || (e?.eligible ?? false), unmet };
			}
		}
	}

	if (can(me, 'demote', ctx)) {
		const m = mode(personNeedsSecondEditor('demote', ctx.subject, me));
		const to = LOWER.filter((r) => rank(r) < rank(subject.role));
		if (to.length > 0 && (m === 'direct' || requestOk)) out.demote = { to, mode: m };
	}

	if (can(me, 'block', ctx)) {
		if (!subject.blocked) {
			const m = mode(personNeedsSecondEditor('block', ctx.subject, me));
			if (m === 'direct' || requestOk) out.block = { mode: m };
		} else {
			const m = mode(!owner && subject.role === 'editor');
			if (m === 'direct' || requestOk) out.unblock = { mode: m };
		}
	}

	if (can(me, 'set-role', ctx)) out.setRole = SETTABLE.filter((r) => r !== subject.role);

	out.clearPasskeys = subject.passkeys > 0 && mayClearPasskeys(me, ctx.subject);
	out.verify = can(me, 'decide') && subject.named && !subject.verified;
	out.unverify = can(me, 'decide') && subject.verified;
	out.decideName = can(me, 'decide') && subject.asksName;
	return out;
}
