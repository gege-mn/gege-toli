// What an editor can do about a person, by step: the words of its link and what it would do, and
// what its confirmation says and asks. What of it is offered is `abilities()`'s to say.

import { m } from '#lib/paraglide/messages.js';
import type { Abilities, Mode } from '#lib/server/admin/abilities.ts';
import type { PersonRow } from '#lib/server/admin/people.ts';
import type { Role } from '#lib/session.ts';
import type { Label } from '#lib/ui/words.ts';
import { REQUEST } from './labels.ts';
import type { Step } from './steps.ts';

export interface Confirmation {
	step: Step;
	title: Label;
	/** What it would do, under its link. */
	does: Label;
	/** What will happen, one point each. */
	points: Label[];
	submit: Label;
	danger?: boolean;
	/** It asks why, and what for. */
	reason?: { hint: Label };
	/** The role to give, the first of them chosen. */
	roles?: { label: Label; options: Role[] };
	/** What its form names: the open request it answers, or the name that was compared. */
	of?: { request: number | string } | { name: string };
	/** Shown but not to be done: the person does not meet what it takes. */
	barred?: boolean;
}

const waits = (mode: Mode): Label[] => (mode === 'request' ? [m.admin_pointRequest] : []);
const submit = (mode: Mode, own: Label) => (mode === 'request' ? m.admin_askSecond : own);
const WHY = { hint: m.admin_reasonHint };

export function actionsOn(
	can: Abilities,
	{ role, name }: Pick<PersonRow, 'role' | 'name'>
): Confirmation[] {
	const out: Confirmation[] = [];
	if (can.promote) {
		const { to, mode, eligible } = can.promote;
		const does = to === 'editor' ? m.admin_pointEditor : m.admin_pointReviewer;
		out.push({
			step: 'promote',
			title: to === 'editor' ? m.admin_promoteEditorTitle : m.admin_promoteReviewerTitle,
			does: eligible ? does : m.admin_pointNotEligible,
			points: [
				does,
				...waits(mode),
				m.admin_pointPublic,
				...(eligible ? [] : [m.admin_pointNotEligible])
			],
			submit: submit(mode, m.admin_promote),
			reason: WHY,
			barred: !eligible
		});
	}
	if (can.demote) {
		const { to, mode } = can.demote;
		out.push({
			step: 'demote',
			title: m.admin_demote,
			does: m.admin_pointDemote,
			points: [m.admin_pointDemote, ...waits(mode), m.admin_pointPublic],
			submit: submit(mode, m.admin_demote),
			danger: true,
			reason: WHY,
			roles: { label: m.admin_demoteTo, options: to.toReversed() }
		});
	}
	if (can.setRole) {
		out.push({
			step: 'setRole',
			title: m.admin_setRole,
			does: m.admin_pointSetRole,
			points: [m.admin_pointSetRole, m.admin_pointPublic],
			submit: m.admin_setRole,
			reason: WHY,
			roles: { label: m.admin_setRoleTo, options: can.setRole }
		});
	}
	if (can.verify) {
		const does = role === 'editor' ? m.admin_pointVerifyEditor : m.admin_pointVerifyWhy;
		out.push({
			step: 'verify',
			title: m.admin_verifyTitle,
			does,
			points: [m.admin_pointVerify, does],
			submit: m.admin_verify,
			of: { name: JSON.stringify(name) }
		});
	}
	if (can.unverify) {
		const does = role === 'editor' ? m.admin_pointUnverifyEditor : m.admin_pointUnverify;
		out.push({
			step: 'unverify',
			title: m.admin_unverifyTitle,
			does,
			points: [does],
			submit: m.admin_unverify,
			danger: true
		});
	}
	if (can.unblock) {
		out.push({
			step: 'unblock',
			title: m.admin_unblock,
			does: m.admin_pointUnblock,
			points: [m.admin_pointUnblock, ...waits(can.unblock.mode), m.admin_pointPrivate],
			submit: submit(can.unblock.mode, m.admin_unblock),
			reason: WHY
		});
	}
	if (can.block) {
		out.push({
			step: 'block',
			title: m.admin_block,
			does: m.admin_pointBlock,
			points: [m.admin_pointBlock, ...waits(can.block.mode), m.admin_pointPrivate],
			submit: submit(can.block.mode, m.admin_block),
			danger: true,
			reason: { hint: m.admin_blockReasonHint }
		});
	}
	if (can.clearPasskeys) {
		out.push({
			step: 'clearPasskeys',
			title: m.admin_clearTitle,
			does: m.admin_pointClear,
			points: [
				m.admin_pointClear,
				m.admin_pointClearAfter,
				m.admin_pointClearWho,
				m.admin_pointPrivate
			],
			submit: m.admin_clear,
			danger: true,
			reason: { hint: m.admin_clearReasonHint }
		});
	}
	return out;
}

/** The answers to the name they ask for, `id` its request. */
export const answersToName = (id: string): Confirmation[] => [
	{
		step: 'acceptName',
		title: m.admin_requestName,
		does: m.admin_pointNameAccept,
		points: [m.admin_pointNameCompare, m.admin_pointNameAccept],
		submit: m.ed_accept,
		of: { request: id }
	},
	{
		step: 'declineName',
		title: m.admin_declineTitle,
		does: m.admin_pointNameDecline,
		points: [m.admin_pointNameDecline],
		submit: m.admin_decline,
		danger: true,
		reason: { hint: m.admin_declineNameHint },
		of: { request: id }
	}
];

/** The answers to the request that waits. */
export function answersTo({ agree, cancel }: Abilities): Confirmation[] {
	const out: Confirmation[] = [];
	if (agree) {
		out.push({
			step: 'agree',
			title: m.admin_agreeTitle,
			does: m.admin_pointAgree,
			points: [REQUEST[agree.action], m.admin_pointAgree],
			submit: m.admin_agree,
			of: { request: agree.id }
		});
	}
	if (cancel) {
		out.push({
			step: 'cancel',
			title: cancel.own ? m.admin_withdrawTitle : m.admin_declineTitle,
			does: m.admin_pointCancel,
			points: [REQUEST[cancel.request.action], m.admin_pointCancel],
			submit: cancel.own ? m.admin_withdraw : m.admin_decline,
			danger: true,
			of: { request: cancel.request.id }
		});
	}
	return out;
}
