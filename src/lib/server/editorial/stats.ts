import type { Contributor } from '../../contributors.ts';
import type { Role } from '../../session.ts';
import { all, first, type Page } from '../db.ts';
import { eventsByActor, type StoredEvent } from '../events.ts';
import {
	eligibility,
	REVIEWER_MIN_ACCEPTED,
	type ContributorStats,
	type Eligibility
} from '../policy.ts';
import { suggestionsByPerson, type ListOptions, type SuggestionSummary } from './suggestions.ts';

const BECAME_REVIEWER = `type = 'role.change' AND json_extract(data, '$.to') = 'reviewer'`;

/** What promotion is judged on (policy.ts `eligibility`). Null for no such person. */
export async function contributorStats(
	db: D1Database,
	id: number
): Promise<ContributorStats | null> {
	const row = await first<{
		role: Role;
		verified: string | null;
		accepted: number;
		decided: number;
		first_at: string | null;
		reviewer_since: string | null;
	}>(
		db,
		`SELECT u.role, u.verified,
			(SELECT COUNT(*) FROM suggestions WHERE actor = u.id AND state = 'accepted') AS accepted,
			(SELECT COUNT(*) FROM suggestions WHERE actor = u.id AND state IN ('accepted', 'rejected'))
				AS decided,
			(SELECT MIN(created_at) FROM suggestions WHERE actor = u.id) AS first_at,
			(SELECT at FROM events WHERE subject = u.id AND ${BECAME_REVIEWER} ORDER BY id DESC LIMIT 1)
				AS reviewer_since
		FROM users u WHERE u.id = ?`,
		id
	);
	if (!row) return null;
	return {
		role: row.role,
		accepted: row.accepted,
		decided: row.decided,
		firstSuggestionAt: row.first_at,
		reviewerSince: row.reviewer_since,
		verified: row.verified !== null
	};
}

export interface ProfileStats {
	/** Every suggestion they opened. */
	suggested: number;
	/** Still undecided. */
	open: number;
	accepted: number;
	rejected: number;
	withdrawn: number;
	votes: number;
	/** Comments not hidden. */
	comments: number;
	/** Suggestions they accepted or rejected, as a reviewer or editor. */
	decisions: number;
	firstSuggestionAt: string | null;
}

export async function profileStats(db: D1Database, id: number): Promise<ProfileStats> {
	const row = await first<Record<keyof ProfileStats, number> & { first_at: string | null }>(
		db,
		`SELECT
			(SELECT COUNT(*) FROM suggestions WHERE actor = ?1) AS suggested,
			(SELECT COUNT(*) FROM suggestions WHERE actor = ?1 AND state IN ('open', 'proposed', 'pending'))
				AS open,
			(SELECT COUNT(*) FROM suggestions WHERE actor = ?1 AND state = 'accepted') AS accepted,
			(SELECT COUNT(*) FROM suggestions WHERE actor = ?1 AND state = 'rejected') AS rejected,
			(SELECT COUNT(*) FROM suggestions WHERE actor = ?1 AND state = 'withdrawn') AS withdrawn,
			(SELECT COUNT(*) FROM votes WHERE actor = ?1) AS votes,
			(SELECT COUNT(*) FROM comments WHERE actor = ?1 AND hidden_at IS NULL) AS comments,
			(SELECT COUNT(*) FROM suggestions WHERE decided_by = ?1 AND state IN ('accepted', 'rejected'))
				AS decisions,
			(SELECT MIN(created_at) FROM suggestions WHERE actor = ?1) AS first_at`,
		id
	);
	return {
		suggested: row?.suggested ?? 0,
		open: row?.open ?? 0,
		accepted: row?.accepted ?? 0,
		rejected: row?.rejected ?? 0,
		withdrawn: row?.withdrawn ?? 0,
		votes: row?.votes ?? 0,
		comments: row?.comments ?? 0,
		decisions: row?.decisions ?? 0,
		firstSuggestionAt: row?.first_at ?? null
	};
}

/** A person's recent work, newest first: their suggestions, and the events they appended. */
export async function recentWork(
	db: D1Database,
	id: number,
	options: { suggestions?: ListOptions; events?: ListOptions } = {}
): Promise<{ suggestions: Page<SuggestionSummary>; events: Page<StoredEvent> }> {
	const [suggestions, events] = await Promise.all([
		suggestionsByPerson(db, id, { limit: 20, ...options.suggestions }),
		eventsByActor(db, id, { limit: 20, ...options.events })
	]);
	return { suggestions, events };
}

export interface Candidate {
	id: number;
	role: Role;
	name: Contributor['name'] | null;
	stats: ContributorStats;
	eligibility: Eligibility;
}

/**
 * People who could be promoted: contributors with enough accepted suggestions to be considered
 * and every reviewer, not blocked, each with what they still lack. Eligible ones first.
 */
export async function promotionCandidates(db: D1Database, now: Date): Promise<Candidate[]> {
	const rows = await all<{
		id: number;
		role: Role;
		name: string | null;
		verified: string | null;
		accepted: number;
		decided: number;
		first_at: string | null;
	}>(
		db,
		`SELECT u.id, u.role, u.name, u.verified,
			COALESCE(SUM(s.state = 'accepted'), 0) AS accepted,
			COALESCE(SUM(s.state IN ('accepted', 'rejected')), 0) AS decided,
			MIN(s.created_at) AS first_at
		FROM users u LEFT JOIN suggestions s ON s.actor = u.id
		WHERE u.role IN ('contributor', 'reviewer') AND u.blocked_at IS NULL
		GROUP BY u.id
		HAVING u.role = 'reviewer' OR accepted >= ?
		ORDER BY u.id`,
		REVIEWER_MIN_ACCEPTED
	);
	const reviewers = rows.filter((r) => r.role === 'reviewer').map((r) => r.id);
	const since = new Map<number, string>();
	for (let i = 0; i < reviewers.length; i += 100) {
		const chunk = reviewers.slice(i, i + 100);
		const found = await all<{ subject: number; at: string }>(
			db,
			`SELECT subject, MAX(at) AS at FROM events
			WHERE subject IN (${chunk.map(() => '?').join(', ')}) AND ${BECAME_REVIEWER}
			GROUP BY subject`,
			...chunk
		);
		for (const f of found) since.set(f.subject, f.at);
	}
	const out = rows.map((r): Candidate => {
		const stats: ContributorStats = {
			role: r.role,
			accepted: r.accepted,
			decided: r.decided,
			firstSuggestionAt: r.first_at,
			reviewerSince: since.get(r.id) ?? null,
			verified: r.verified !== null
		};
		return {
			id: r.id,
			role: r.role,
			name: r.name ? (JSON.parse(r.name) as Contributor['name']) : null,
			stats,
			eligibility: eligibility(stats, now)
		};
	});
	const eligible = (c: Candidate) =>
		c.eligibility.next !== null && c.eligibility.eligible ? 0 : 1;
	return out.sort((a, b) => eligible(a) - eligible(b) || a.id - b.id);
}
