import { planQuery, RANKS, type QueryKey, type QueryPlan, type Rank } from './keys.ts';

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;
export const MAX_OFFSET = 1000;
/**
 * The most matches a count is sure of: past it the substring matches are capped
 * (`SUBSTRING_CAP`), so a count says only "more than this".
 */
export const MAX_COUNT = 1000;
/** Trigram search finds nothing in a shorter text. */
const MIN_SUBSTRING = 3;
/** The most substring matches considered, so a common trigram cannot make a query slow. */
const SUBSTRING_CAP = 1000;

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
	/** How many entries match in all, with the same parameters; at most `MAX_COUNT` is exact. */
	countSql: string;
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

/** D1 refuses a compound SELECT of more than five terms; the statement has at most four. */
export const MAX_COMPOUND = 5;
/** A key shorter than this is a short prefix, which matches only short keys. */
const SHORT_PREFIX = 3;
/**
 * The longest key a short prefix matches, as `search_keys_short` (migrations/0001) indexes
 * them: a one-letter prefix otherwise reads tens of thousands of rows, on every keystroke.
 */
export const SHORT_KEY = 6;

/**
 * The statement for a search, its parameters, and how it was planned; `null`
 * when the query has nothing to look up. Matches are ranked exact, then
 * prefix, then substring; within each, live entries before rejected ones, then
 * by how the key matched (`RANKS`), then ruled, proposed, the rest, then the
 * shorter key, then the entry number.
 *
 * The query's keys are a VALUES table joined to `search_keys`, each key with
 * the upper bound of its prefix range, its tier and Latin reading (`base`),
 * its best rank, and whether it is a short prefix (`SHORT_PREFIX`). CROSS JOIN keeps the keys as the outer loop, so each key is
 * one index lookup or one index range. Scores are built from small whole
 * numbers of our own, never from the query, so they are written into the
 * statement; every string is a parameter.
 */
export function searchQuery(q: string, options: SearchOptions = {}): SearchQuery | null {
	const plan = planQuery(q);
	if (plan.keys.length === 0) return null;
	const limit = whole(options.limit, DEFAULT_LIMIT, MAX_LIMIT) || DEFAULT_LIMIT;
	const offset = whole(options.offset, 0, MAX_OFFSET);
	const params: string[] = [];
	const isShort = (k: QueryKey) => [...k.key].length < SHORT_PREFIX;
	const rows = plan.keys.map((k) => {
		params.push(k.key, prefixEnd(k.key));
		return `(?, ?, ${k.tier * 100 + k.alt}, ${k.rank}, ${isShort(k) ? 1 : 0})`;
	});
	const score = (stage: number) => `${stage * 1000} + q.base + MAX(s.rank, q.rank) * 10`;
	const parts = [
		`SELECT s.word_id, ${score(0)} AS score, 0 AS len FROM q CROSS JOIN search_keys AS s ON s.key = q.key`
	];
	if (options.prefix !== false) {
		const prefix = `SELECT s.word_id, ${score(1)} AS score, length(s.key) AS len FROM q CROSS JOIN`;
		if (plan.keys.some((k) => !isShort(k))) {
			parts.push(`${prefix} search_keys AS s ON q.short = 0 AND s.key >= q.key AND s.key < q.hi`);
		}
		if (plan.keys.some(isShort)) {
			parts.push(
				`${prefix} search_keys AS s INDEXED BY search_keys_short ON q.short = 1 AND s.key >= q.key AND s.key < q.hi AND length(s.key) <= ${SHORT_KEY}`
			);
		}
	}
	const match = options.substring === false ? null : ftsMatch(plan.texts);
	if (match !== null) {
		parts.push(
			`SELECT word_id, 2000 AS score, length(text) AS len FROM (SELECT CAST(word_id AS INTEGER) AS word_id, text FROM search_text WHERE search_text MATCH ? LIMIT ${SUBSTRING_CAP})`
		);
		params.push(match);
	}

	const keys = `WITH q (key, hi, base, rank, short) AS (VALUES ${rows.join(', ')})`;
	const live = options.rejected === false ? "WHERE w.status <> 'rejected'" : '';
	const countSql = [
		keys,
		'SELECT COUNT(*) AS n FROM (SELECT word_id FROM (',
		parts.join('\nUNION ALL\n'),
		') GROUP BY word_id) AS m',
		live ? `JOIN words AS w ON w.id = m.word_id ${live}` : ''
	]
		.filter((line) => line !== '')
		.join('\n');
	const sql = [
		keys,
		'SELECT w.id AS id, w.doc AS doc, w.status AS status, m.score AS score',
		'FROM (SELECT word_id, MIN(score) AS score, MIN(len) AS len FROM (',
		parts.join('\nUNION ALL\n'),
		') GROUP BY word_id) AS m',
		'JOIN words AS w ON w.id = m.word_id',
		live,
		"ORDER BY m.score / 1000, w.status = 'rejected', m.score, CASE w.status WHEN 'ruled' THEN 0 WHEN 'proposed' THEN 1 WHEN 'unreviewed' THEN 2 ELSE 3 END, m.len, w.id",
		`LIMIT ${limit + 1} OFFSET ${offset}`
	]
		.filter((line) => line !== '')
		.join('\n');
	return { sql, params, countSql, limit, offset, plan };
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
