import { rank, type Role, type SessionUser } from '../../session.ts';
import { first, run } from '../db.ts';
import { can } from '../policy.ts';
import {
	acting,
	allow,
	EditorialError,
	limited,
	LIMITS,
	nowOf,
	required,
	text,
	type Options
} from './common.ts';
import { LIVE, loadSuggestion } from './suggestions.ts';

// Votes and comments are opinions, not changes: they are not in the event log.

/**
 * Sets the person's vote on a suggestion: 1 for, -1 against, 0 to take it back. One vote per
 * person, never on one's own suggestion, and only while it is undecided.
 */
export async function vote(
	db: D1Database,
	user: SessionUser | null,
	suggestionId: number,
	value: -1 | 0 | 1,
	options: Options = {}
): Promise<void> {
	const me = await acting(db, user);
	allow(can(me, 'vote'), 'vote');
	if (value !== -1 && value !== 0 && value !== 1) {
		throw new EditorialError('invalid', ['a vote is 1, -1 or 0']);
	}
	const s = await loadSuggestion(db, suggestionId);
	if (s.actor === me.id) throw new EditorialError('forbidden', ['not on your own suggestion']);
	if (!LIVE.includes(s.state)) {
		throw new EditorialError('state', [`suggestion ${suggestionId} is ${s.state}`]);
	}
	await limited(db, 'vote', me, options);
	if (value === 0) {
		await run(db, 'DELETE FROM votes WHERE suggestion_id = ? AND actor = ?', suggestionId, me.id);
		return;
	}
	await run(
		db,
		`INSERT INTO votes (suggestion_id, actor, value, created_at) VALUES (?, ?, ?, ?)
		ON CONFLICT (suggestion_id, actor) DO UPDATE SET value = excluded.value, created_at = excluded.created_at`,
		suggestionId,
		me.id,
		value,
		nowOf(options)
	);
}

export interface Comment {
	id: number;
	suggestionId: number;
	actor: number;
	body: string;
	createdAt: string;
}

/** Adds a comment to a suggestion, decided or not. */
const REPEAT_MS = 10 * 60 * 1000;

export async function addComment(
	db: D1Database,
	user: SessionUser | null,
	suggestionId: number,
	body: string,
	options: Options = {}
): Promise<Comment> {
	const me = await acting(db, user);
	allow(can(me, 'comment'), 'comment');
	const said = required(body, LIMITS.comment, 'comment');
	await loadSuggestion(db, suggestionId);
	await limited(db, 'comment', me, options);
	const at = nowOf(options);
	// One statement, so two submits of the same words racing each other leave one comment.
	const since = new Date(Date.parse(at) - REPEAT_MS).toISOString();
	const row = await first<{ id: number }>(
		db,
		`INSERT INTO comments (suggestion_id, actor, body, created_at)
		 SELECT ?1, ?2, ?3, ?4 WHERE NOT EXISTS (
		   SELECT 1 FROM comments WHERE suggestion_id = ?1 AND actor = ?2 AND body = ?3 AND created_at >= ?5
		 ) RETURNING id`,
		suggestionId,
		me.id,
		said,
		at,
		since
	);
	if (row) return { id: row.id, suggestionId, actor: me.id, body: said, createdAt: at };
	const same = await first<{ id: number; created_at: string }>(
		db,
		'SELECT id, created_at FROM comments WHERE suggestion_id = ? AND actor = ? AND body = ? ORDER BY id DESC LIMIT 1',
		suggestionId,
		me.id,
		said
	);
	return { id: same!.id, suggestionId, actor: me.id, body: said, createdAt: same!.created_at };
}

/**
 * Hides a comment, or shows it again (`hidden` false), with the reviewer's reason. Reviewers and
 * above; a comment by the owner only the owner hides, and only someone of at least the hider's
 * role shows it again.
 */
export async function hideComment(
	db: D1Database,
	user: SessionUser | null,
	commentId: number,
	how: boolean | { hidden: boolean; reason?: string | null } = true,
	options: Options = {}
): Promise<void> {
	const hidden = typeof how === 'boolean' ? how : how.hidden;
	const reason = typeof how === 'boolean' ? null : text(how.reason, LIMITS.words, 'reason');
	const me = await acting(db, user);
	allow(can(me, 'hide-comment'), 'hide a comment');
	const c = await first<{
		actor: number;
		hidden_at: string | null;
		role: string | null;
		hider_role: string | null;
	}>(
		db,
		`SELECT c.actor, c.hidden_at, u.role, h.role AS hider_role FROM comments c
		LEFT JOIN users u ON u.id = c.actor LEFT JOIN users h ON h.id = c.hidden_by
		WHERE c.id = ?`,
		commentId
	);
	if (!c) throw new EditorialError('not-found', [`comment ${commentId}`]);
	if (c.role === 'owner' && me.role !== 'owner') {
		throw new EditorialError('forbidden', ['not a comment by the owner']);
	}
	if ((c.hidden_at !== null) === hidden) {
		throw new EditorialError('unchanged', [hidden ? 'already hidden' : 'not hidden']);
	}
	// A reviewer cannot overturn an editor's or the owner's hiding: the hider's role as it is now.
	if (!hidden && c.hider_role !== null && rank(me.role) < rank(c.hider_role as Role)) {
		throw new EditorialError('forbidden', [`shown again only by ${c.hider_role} or above`]);
	}
	await run(
		db,
		'UPDATE comments SET hidden_at = ?, hidden_by = ?, hidden_reason = ? WHERE id = ?',
		hidden ? nowOf(options) : null,
		hidden ? me.id : null,
		hidden ? reason : null,
		commentId
	);
}
