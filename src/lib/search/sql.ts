import { planQuery, RANKS, type QueryKey, type QueryPlan, type Rank } from './keys.ts';

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;
export const MAX_OFFSET = 1000;
/** Trigram search finds nothing in a shorter text. */
export const MIN_SUBSTRING = 3;
/** The most substring matches considered, so a common trigram cannot make a query slow. */
export const SUBSTRING_CAP = 1000;

export type Stage = 'exact' | 'prefix' | 'substring';
const STAGES: Stage[] = ['exact', 'prefix', 'substring'];

export interface SearchOptions {
	limit?: number;
	offset?: number;
	/** Match keys that start with the query; on by default. */
	prefix?: boolean;
	/** Match the query anywhere in an entry, three characters or more; on by default. */
	substring?: boolean;
	/** Include rejected entries, after the live entries of each stage; on by default. */
	rejected?: boolean;
}

export interface SearchQuery {
	sql: string;
	params: string[];
	/** The page size asked for. The statement returns one row more when there is a next page. */
	limit: number;
	offset: number;
	plan: QueryPlan;
}

/** A row of the statement. */
export interface SearchRow {
	id: number;
	doc: string;
	status: string;
	score: number;
}

/** The upper bound of a prefix range: every key that starts with `key` sorts below it. */
export const prefixEnd = (key: string) => key + '\uFFFF';

/** One FTS5 phrase: inside double quotes every character is literal except a doubled quote. */
export const ftsPhrase = (text: string) => `"${text.replace(/"/gu, '""')}"`;

/** An FTS5 query matching any of the texts, or `null` when none is long enough for trigrams. */
export function ftsMatch(texts: readonly string[]): string | null {
	const phrases = texts
		.map((t) => t.replace(/\p{Cc}/gu, ''))
		.filter((t) => [...t].length >= MIN_SUBSTRING)
		.map(ftsPhrase);
	return phrases.length > 0 ? phrases.join(' OR ') : null;
}

const whole = (value: number | undefined, fallback: number, max: number) =>
	value === undefined || !Number.isFinite(value)
		? fallback
		: Math.min(max, Math.max(0, Math.trunc(value)));

// Scores are built from small whole numbers of our own, never from the query,
// so they are written into the statement; every string is a parameter.
const score = (stage: number, k: QueryKey) =>
	`${stage * 1000 + k.tier * 100 + k.alt} + MAX(rank, ${k.rank}) * 10`;

/**
 * The statement for a search, its parameters, and how it was planned; `null`
 * when the query has nothing to look up. Matches are ranked exact, then
 * prefix, then substring; within each, live entries before rejected ones, then
 * by how the key matched (`RANKS`), then ruled, proposed, the rest, then the
 * shorter key, then the entry number.
 */
export function searchQuery(q: string, options: SearchOptions = {}): SearchQuery | null {
	const plan = planQuery(q);
	if (plan.keys.length === 0) return null;
	const limit = whole(options.limit, DEFAULT_LIMIT, MAX_LIMIT) || DEFAULT_LIMIT;
	const offset = whole(options.offset, 0, MAX_OFFSET);
	const parts: string[] = [];
	const params: string[] = [];

	for (const k of plan.keys) {
		parts.push(`SELECT word_id, ${score(0, k)} AS score, 0 AS len FROM search_keys WHERE key = ?`);
		params.push(k.key);
	}
	if (options.prefix !== false) {
		for (const k of plan.keys) {
			parts.push(
				`SELECT word_id, ${score(1, k)} AS score, length(key) AS len FROM search_keys WHERE key >= ? AND key < ?`
			);
			params.push(k.key, prefixEnd(k.key));
		}
	}
	const match = options.substring === false ? null : ftsMatch(plan.texts);
	if (match !== null) {
		parts.push(
			`SELECT word_id, 2000 AS score, length(text) AS len FROM (SELECT CAST(word_id AS INTEGER) AS word_id, text FROM search_text WHERE search_text MATCH ? LIMIT ${SUBSTRING_CAP})`
		);
		params.push(match);
	}

	const sql = [
		'SELECT w.id AS id, w.doc AS doc, w.status AS status, m.score AS score',
		'FROM (SELECT word_id, MIN(score) AS score, MIN(len) AS len FROM (',
		parts.join('\nUNION ALL\n'),
		') GROUP BY word_id) AS m',
		'JOIN words AS w ON w.id = m.word_id',
		options.rejected === false ? "WHERE w.status <> 'rejected'" : '',
		"ORDER BY m.score / 1000, w.status = 'rejected', m.score, CASE w.status WHEN 'ruled' THEN 0 WHEN 'proposed' THEN 1 WHEN 'unreviewed' THEN 2 ELSE 3 END, m.len, w.id",
		`LIMIT ${limit + 1} OFFSET ${offset}`
	]
		.filter((line) => line !== '')
		.join('\n');
	return { sql, params, limit, offset, plan };
}

export interface Match {
	stage: Stage;
	/** How the entry matched; `null` for a substring match, which does not say. */
	rank: Rank | null;
	/** 1 when only a folded form matched: the bichig without its FVS and MVS, or the romanization folded. */
	tier: number;
	/** Which Latin reading matched, 0 the likeliest. */
	alt: number;
}

/** What a row's `score` says about how it matched. */
export function decodeScore(score: number): Match {
	const stage = STAGES[Math.floor(score / 1000)] ?? 'substring';
	return {
		stage,
		rank: stage === 'substring' ? null : (RANKS[Math.floor(score / 10) % 10] ?? null),
		tier: Math.floor(score / 100) % 10,
		alt: score % 10
	};
}

/** The page of rows the statement returned, and whether there is a next one. */
export const page = <T>(rows: readonly T[], limit: number) => ({
	rows: rows.slice(0, limit),
	more: rows.length > limit
});
