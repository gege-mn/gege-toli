import type { Contributor } from '../../contributors.ts';
import { rank, type Role, type SessionUser } from '../../session.ts';
import { all, batch, first, page, prepare, type Page, type Value } from '../db.ts';
import { transact, type StoredEvent } from '../events.ts';
import { can, eligibility, personNeedsSecondEditor, type Action } from '../policy.ts';
import {
	acting,
	allow,
	EditorialError,
	LIMITS,
	nowOf,
	person,
	required,
	stillEditor,
	text,
	type Options,
	type PersonRow
} from './common.ts';
import { contributorStats } from './stats.ts';

// Role changes are `role.change` events. Making an editor, and demoting, blocking or unblocking
// one, waits for a second editor unless the owner does it: the first editor's request is kept in
// role_requests (not an event: nothing has changed yet), and the second agrees by taking the same
// action or by `agreeRequest`; the change then records both. Blocking is not public and not an
// event; the blocks table keeps who did it.

export type PersonAction = 'promote' | 'demote' | 'block' | 'unblock' | 'set-role';
type RequestAction = 'make-editor' | 'demote' | 'block' | 'unblock';

export type PersonResult =
	| { state: 'applied'; from: Role; to: Role; event: StoredEvent }
	| { state: 'blocked' | 'unblocked' }
	| { state: 'requested'; requestId: number };

export interface RoleRequest {
	id: number;
	subject: number;
	action: RequestAction;
	fromRole: Role;
	toRole: Role | null;
	reason: string | null;
	firstBy: number;
	createdAt: string;
	state: 'open' | 'done' | 'cancelled';
	secondBy: number | null;
	closedAt: string | null;
}

interface RequestRow extends Record<string, unknown> {
	id: number;
	subject: number;
	action: string;
	from_role: string;
	to_role: string | null;
	reason: string | null;
	first_by: number;
	created_at: string;
	state: string;
	second_by: number | null;
	closed_at: string | null;
}

const toRequest = (r: RequestRow): RoleRequest => ({
	id: r.id,
	subject: r.subject,
	action: r.action as RequestAction,
	fromRole: r.from_role as Role,
	toRole: r.to_role as Role | null,
	reason: r.reason,
	firstBy: r.first_by,
	createdAt: r.created_at,
	state: r.state as RoleRequest['state'],
	secondBy: r.second_by,
	closedAt: r.closed_at
});

const REQUEST = 'SELECT * FROM role_requests';

const openRequestFor = async (db: D1Database, subject: number) => {
	const row = await first<RequestRow>(
		db,
		`${REQUEST} WHERE subject = ? AND state = 'open'`,
		subject
	);
	return row ? toRequest(row) : null;
};

interface Intent {
	action: PersonAction;
	subject: number;
	to?: Role;
	reason?: string | null;
}

/** The request a change carries out, if any: who asked, and why. */
interface Agreed {
	first: number | null;
	request: number | null;
	reason: string | null;
}

type Decision =
	| ({ kind: 'role'; from: Role; to: Role } & Agreed)
	| ({ kind: 'block' | 'unblock' } & Agreed)
	| { kind: 'request'; action: RequestAction; from: Role; to: Role | null };

const LOWER: readonly Role[] = ['contributor', 'reviewer'];
const SETTABLE: readonly Role[] = ['contributor', 'reviewer', 'editor'];

const REQUESTED_AS: Partial<Record<PersonAction, RequestAction>> = {
	promote: 'make-editor',
	demote: 'demote',
	block: 'block',
	unblock: 'unblock'
};

/**
 * The open request that the owner's taking the same action carries out, so that the change
 * credits the editor who asked and closes it as done rather than cancelling it.
 */
async function requestCarriedOut(
	db: D1Database,
	me: SessionUser,
	subject: PersonRow,
	action: PersonAction,
	to: Role | null
): Promise<Agreed | null> {
	const open = await openRequestFor(db, subject.id);
	if (!open || open.action !== REQUESTED_AS[action] || open.toRole !== to) return null;
	if (open.firstBy === me.id || open.fromRole !== subject.role) return null;
	if (!stillEditor(await person(db, open.firstBy))) return null;
	return { first: open.firstBy, request: open.id, reason: open.reason };
}

/** What taking `intent` would do now, or why it may not be taken. */
async function decide(
	db: D1Database,
	me: SessionUser,
	intent: Intent,
	now: Date
): Promise<Decision> {
	const subject = await person(db, intent.subject);
	if (!subject) throw new EditorialError('not-found', [`contributor ${intent.subject}`]);
	const ctx = { subject: { id: subject.id, role: subject.role } };
	const owner = me.role === 'owner';
	let request: RequestAction | null = null;
	let from = subject.role;
	let to: Role | null = null;

	const eligible = async (next: 'reviewer' | 'editor') => {
		if (owner) return;
		const stats = await contributorStats(db, subject.id);
		const e = stats ? eligibility(stats, now) : null;
		if (!e || e.next !== next || !e.eligible) {
			throw new EditorialError('forbidden', [
				`not yet eligible: ${e && e.next !== null ? e.unmet.join(', ') : 'no next role'}`
			]);
		}
	};
	const notBlocked = (p: PersonRow) => {
		if (p.blocked) throw new EditorialError('state', [`contributor ${p.id} is blocked`]);
	};

	switch (intent.action) {
		case 'promote': {
			const action: Action = subject.role === 'reviewer' ? 'make-editor' : 'promote-reviewer';
			allow(can(me, action, ctx), `promote contributor ${subject.id}`);
			notBlocked(subject);
			to = subject.role === 'reviewer' ? 'editor' : 'reviewer';
			await eligible(to);
			if (action === 'make-editor' && personNeedsSecondEditor('make-editor', subject, me)) {
				request = 'make-editor';
			}
			break;
		}
		case 'demote': {
			allow(can(me, 'demote', ctx), `demote contributor ${subject.id}`);
			to = intent.to ?? LOWER[rank(subject.role) - 1];
			if (!LOWER.includes(to) || rank(to) >= rank(subject.role)) {
				throw new EditorialError('invalid', [`${to} is not below ${subject.role}`]);
			}
			if (personNeedsSecondEditor('demote', subject, me)) request = 'demote';
			break;
		}
		case 'set-role': {
			allow(can(me, 'set-role', ctx), 'set a role');
			to = intent.to ?? null;
			if (to === null || !SETTABLE.includes(to)) {
				throw new EditorialError('invalid', ['the role is contributor, reviewer or editor']);
			}
			if (to === subject.role) throw new EditorialError('unchanged', [`already ${to}`]);
			break;
		}
		case 'block':
		case 'unblock': {
			allow(can(me, 'block', ctx), `${intent.action} contributor ${subject.id}`);
			if (subject.blocked === (intent.action === 'block')) {
				throw new EditorialError('unchanged', [
					intent.action === 'block' ? 'already blocked' : 'not blocked'
				]);
			}
			// Unblocking an editor gives an editor back, so it waits for a second as making one does.
			const second =
				intent.action === 'block'
					? personNeedsSecondEditor('block', subject, me)
					: !owner && subject.role === 'editor';
			if (second) request = intent.action;
			break;
		}
	}

	if (request === null) {
		const agreed = (owner && (await requestCarriedOut(db, me, subject, intent.action, to))) || {
			first: null,
			request: null,
			reason: null
		};
		return to === null
			? { kind: intent.action as 'block' | 'unblock', ...agreed }
			: { kind: 'role', from, to, ...agreed };
	}
	const open = await openRequestFor(db, subject.id);
	if (!open) return { kind: 'request', action: request, from, to };
	if (open.action !== request || open.toRole !== to) {
		throw new EditorialError('state', [
			`request ${open.id} about this person is open: agree to it or cancel it first`
		]);
	}
	if (open.firstBy === me.id) {
		throw new EditorialError('same-editor', ['a second editor must be someone else']);
	}
	allow(can(me, 'second', { first: open.firstBy }), 'agree as the second editor');
	if (open.fromRole !== subject.role) {
		throw new EditorialError('stale', [`contributor ${subject.id} is no longer ${open.fromRole}`]);
	}
	if (!stillEditor(await person(db, open.firstBy))) {
		throw new EditorialError('state', [
			`contributor ${open.firstBy}, who asked, is no longer an editor: cancel the request`
		]);
	}
	from = open.fromRole;
	const agreed = { first: open.firstBy, request: open.id, reason: open.reason };
	return to === null
		? { kind: request as 'block' | 'unblock', ...agreed }
		: { kind: 'role', from, to, ...agreed };
}

const closeRequest = (db: D1Database, id: number, by: number, at: string) =>
	prepare(
		db,
		"UPDATE role_requests SET state = 'done', second_by = ?, closed_at = ? WHERE id = ? AND state = 'open'",
		[by, at, id]
	);

async function act(
	db: D1Database,
	user: SessionUser | null,
	intent: Intent,
	options: Options
): Promise<PersonResult> {
	const reasonText = text(intent.reason, LIMITS.words, 'reason');
	const nowDate = () => new Date(nowOf(options));
	const me = await acting(db, user);
	const d = await decide(db, me, intent, nowDate());

	if (d.kind === 'request') {
		if (d.action === 'block' && reasonText === null) {
			throw new EditorialError('invalid', ['reason is required']);
		}
		try {
			const row = await first<{ id: number }>(
				db,
				`INSERT INTO role_requests (subject, action, from_role, to_role, reason, first_by, created_at)
				VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
				intent.subject,
				d.action,
				d.from,
				d.to,
				reasonText,
				me.id,
				nowOf(options)
			);
			return { state: 'requested', requestId: row!.id };
		} catch (e) {
			if (e instanceof Error && /UNIQUE constraint failed: role_requests/.test(String(e.message))) {
				throw new EditorialError('duplicate', ['a request about this person is already open']);
			}
			throw e;
		}
	}

	if (d.kind !== 'role') {
		// Carrying out a request, the reason is the one it was asked for.
		const reason =
			d.reason ??
			(d.kind === 'block' ? required(intent.reason, LIMITS.words, 'reason') : reasonText);
		const at = nowOf(options);
		const blocking = d.kind === 'block';
		const was = blocking ? 'NULL' : 'NOT NULL';
		// The log row first, while the guard still sees the state before the change.
		await batch(db, [
			prepare(
				db,
				`INSERT INTO blocks (subject, action, actor, first_by, reason, at)
				SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS
				(SELECT 1 FROM users WHERE id = ? AND blocked_at IS ${was})`,
				[intent.subject, d.kind, me.id, d.first, reason, at, intent.subject]
			),
			prepare(
				db,
				`UPDATE users SET blocked_at = ?, blocked_reason = ? WHERE id = ? AND blocked_at IS ${was}`,
				[blocking ? at : null, blocking ? reason : null, intent.subject]
			),
			...(blocking
				? [prepare(db, 'DELETE FROM sessions WHERE user_id = ?', [intent.subject])]
				: []),
			...(d.request !== null ? [closeRequest(db, d.request, me.id, at)] : [])
		]);
		return { state: blocking ? 'blocked' : 'unblocked' };
	}

	const { from, to } = d;
	const { events } = await transact(
		db,
		async () => {
			const again = await acting(db, user);
			const r = await decide(db, again, intent, nowDate());
			if (r.kind !== 'role' || r.from !== from || r.to !== to) {
				throw new EditorialError('stale', ['the person changed while this was decided']);
			}
			return {
				events: [
					{
						actor: again.id,
						type: 'role.change',
						subject: intent.subject,
						data:
							r.first !== null
								? { from: r.from, to: r.to, first: r.first }
								: { from: r.from, to: r.to },
						reason: r.reason ?? reasonText
					}
				],
				statements: (evs: StoredEvent[]) => [
					prepare(db, 'UPDATE users SET role = ? WHERE id = ? AND role = ?', [
						r.to,
						intent.subject,
						r.from
					]),
					...(r.request !== null ? [closeRequest(db, r.request, again.id, evs[0].at)] : []),
					// Any other request about the person was about the role they no longer have.
					prepare(
						db,
						"UPDATE role_requests SET state = 'cancelled', second_by = ?, closed_at = ? WHERE subject = ? AND state = 'open'",
						[again.id, evs[0].at, intent.subject]
					)
				]
			};
		},
		options
	);
	return { state: 'applied', from, to, event: events[0] };
}

/**
 * One step up: contributor to reviewer by one editor; reviewer to editor with a second editor.
 * Both need the thresholds of policy.ts, unless the owner promotes.
 */
export const promote = (
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { reason?: string | null } = {},
	options: Options = {}
) => act(db, user, { action: 'promote', subject, reason: input.reason }, options);

/** Down to `to`, by default one step; demoting an editor waits for a second editor. */
export const demote = (
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { to?: 'contributor' | 'reviewer'; reason?: string | null } = {},
	options: Options = {}
) => act(db, user, { action: 'demote', subject, to: input.to, reason: input.reason }, options);

/** Any role but the owner's, alone: the owner's only. */
export const setRole = (
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { to: Role; reason?: string | null },
	options: Options = {}
) => act(db, user, { action: 'set-role', subject, to: input.to, reason: input.reason }, options);

/** Blocks a person, with a reason; blocking an editor waits for a second editor. */
export const block = (
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { reason: string },
	options: Options = {}
) => act(db, user, { action: 'block', subject, reason: input.reason }, options);

export const unblock = (
	db: D1Database,
	user: SessionUser | null,
	subject: number,
	input: { reason?: string | null } = {},
	options: Options = {}
) => act(db, user, { action: 'unblock', subject, reason: input.reason }, options);

/** A second editor agrees to an open request, which is then carried out. */
export async function agreeRequest(
	db: D1Database,
	user: SessionUser | null,
	requestId: number,
	options: Options = {}
): Promise<PersonResult> {
	const row = await first<RequestRow>(db, `${REQUEST} WHERE id = ?`, requestId);
	if (!row) throw new EditorialError('not-found', [`request ${requestId}`]);
	const r = toRequest(row);
	if (r.state !== 'open') throw new EditorialError('state', [`request ${requestId} is ${r.state}`]);
	const action: PersonAction = r.action === 'make-editor' ? 'promote' : r.action;
	return act(
		db,
		user,
		{ action, subject: r.subject, to: r.toRole ?? undefined, reason: r.reason },
		options
	);
}

/** Closes an open request: the editor who asked withdraws it, or another declines it; never the person it is about. */
export async function cancelRequest(
	db: D1Database,
	user: SessionUser | null,
	requestId: number,
	options: Options = {}
): Promise<void> {
	const me = await acting(db, user);
	allow(can(me, 'decide'), 'cancel a request');
	const row = await first<{ subject: number }>(
		db,
		'SELECT subject FROM role_requests WHERE id = ?',
		requestId
	);
	if (!row) throw new EditorialError('not-found', [`request ${requestId}`]);
	// A request is about its subject, who neither agrees to it nor declines it.
	if (row.subject === me.id) throw new EditorialError('forbidden', ['not a request about you']);
	const out = await prepare(
		db,
		"UPDATE role_requests SET state = 'cancelled', second_by = ?, closed_at = ? WHERE id = ? AND state = 'open'",
		[me.id, nowOf(options), requestId]
	).run();
	if (out.meta.changes === 0) {
		const exists = await first(db, 'SELECT id FROM role_requests WHERE id = ?', requestId);
		throw exists
			? new EditorialError('state', [`request ${requestId} is closed`])
			: new EditorialError('not-found', [`request ${requestId}`]);
	}
}

export async function openRequests(db: D1Database): Promise<RoleRequest[]> {
	return (await all<RequestRow>(db, `${REQUEST} WHERE state = 'open' ORDER BY id`)).map(toRequest);
}

export interface PersonSummary {
	id: number;
	role: Role;
	name: Contributor['name'] | null;
	display: 'named' | 'numbered';
	blockedAt: string | null;
	blockedReason: string | null;
	createdAt: string;
}

/** People for /admin, newest first; never their address. */
export async function listPeople(
	db: D1Database,
	filter: { role?: Role; blocked?: boolean } = {},
	options: { before?: number | null; limit?: number } = {}
): Promise<Page<PersonSummary>> {
	const where: string[] = [];
	const params: Value[] = [];
	if (filter.role) {
		where.push('role = ?');
		params.push(filter.role);
	}
	if (filter.blocked !== undefined) {
		where.push(filter.blocked ? 'blocked_at IS NOT NULL' : 'blocked_at IS NULL');
	}
	const p = await page<{
		id: number;
		role: Role;
		name: string | null;
		display: string;
		blocked_at: string | null;
		blocked_reason: string | null;
		created_at: string;
	}>(
		db,
		`SELECT id, role, name, display, blocked_at, blocked_reason, created_at FROM users
		WHERE ${[...where, '{where}'].join(' AND ')}`,
		params,
		options
	);
	return {
		items: p.items.map((r) => ({
			id: r.id,
			role: r.role,
			name: r.name ? (JSON.parse(r.name) as Contributor['name']) : null,
			display: r.display === 'numbered' ? 'numbered' : 'named',
			blockedAt: r.blocked_at,
			blockedReason: r.blocked_reason,
			createdAt: r.created_at
		})),
		next: p.next
	};
}

/** Who blocked and unblocked the person, oldest first. */
export async function blockHistory(db: D1Database, subject: number) {
	return all<{
		id: number;
		action: 'block' | 'unblock';
		actor: number;
		first_by: number | null;
		reason: string | null;
		at: string;
	}>(
		db,
		'SELECT id, action, actor, first_by, reason, at FROM blocks WHERE subject = ? ORDER BY id',
		subject
	);
}
