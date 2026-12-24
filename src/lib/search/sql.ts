import { SETS, type WordSet } from '../sets.ts';
import { bareKey, planQuery, RANKS, type QueryKey, type QueryPlan, type Rank } from './keys.ts';
import { REJECTED, SET_ORDER, SET_SPAN, TEXT_SPAN } from './standing.ts';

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
/** The most substring matches considered in a set, so a common trigram cannot make a query slow. */
const SUBSTRING_CAP = MAX_COUNT;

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
	/** Only the entries of one set. */
	set?: WordSet | null;
}

export interface SearchQuery {
	sql: string;
	params: string[];
	/**
	 * How many entries of each set match, whichever set was asked for, with the same parameters: a
	 * row `{ part, n }` for each place of `SET_ORDER` that has any. At most `MAX_COUNT` is exact.
	 */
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
	score: number;
	/** The entry's first sense with any text, whole. */
	gist: string | null;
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

/** D1 refuses a compound SELECT of more than five terms; each here has at most four. */
export const MAX_COMPOUND = 5;
/** A key shorter than this is a short prefix, which matches only short keys. */
const SHORT_PREFIX = 3;
/**
 * The longest key a short prefix matches, as `search_keys_short` (migrations/0009) indexes
 * them: a one-letter prefix otherwise reads tens of thousands of rows, on every keystroke.
 */
export const SHORT_KEY = 6;

const isShort = ({ key }: QueryKey) => [...bareKey(key)].length < SHORT_PREFIX;

/** SQL for the numbers from a set's first to the next set's, each standing `span` numbers wide. */
const within = (number: string, set: WordSet, span = 1) => {
	const from = SET_ORDER.indexOf(set) * SET_SPAN * span;
	return `${number} >= ${from} AND ${number} < ${from + SET_SPAN * span}`;
};

/** SQL for an entry's first sense with any text, by its number. */
export const senseOf = (id: string) => `(SELECT json_extract(sense.value, '$.text')
	FROM definitions AS d, json_each(d.doc, '$.senses') AS sense
	WHERE d.word_id = ${id} AND json_extract(sense.value, '$.text') <> '' ORDER BY d.n LIMIT 1)`;

/**
 * The statement for a search, its parameters, and how it was planned; `null`
 * when the query has nothing to look up. Matches are ranked exact, then
 * prefix, then substring; within each, live entries before rejected ones, then
 * by how the key matched (`RANKS`), then by the entry's standing
 * (`standing.ts`), then the shorter key, then the entry number.
 *
 * The query's keys are a VALUES table joined to `search_keys`, each key with
 * the upper bound of its prefix range, its tier and Latin reading (`base`),
 * its best rank, and whether it is a short prefix (`SHORT_PREFIX`). CROSS JOIN
 * keeps the keys as the outer loop, so each key is one index lookup or one
 * index range, and `words` is read for the page's entries only. Scores are
 * built from small whole numbers of our own, never from the query, so they are
 * written into the statement; every string is a parameter.
 */
export function searchQuery(q: string, options: SearchOptions = {}): SearchQuery | null {
	const plan = planQuery(q);
	if (plan.keys.length === 0) return null;
	const limit = whole(options.limit, DEFAULT_LIMIT, MAX_LIMIT) || DEFAULT_LIMIT;
	const offset = whole(options.offset, 0, MAX_OFFSET);
	const params: string[] = [];
	const bind = (value: string) => `?${params.push(value)}`;

	const rows = plan.keys.map(
		(k) =>
			`(${bind(k.key)}, ${bind(prefixEnd(k.key))}, ${k.tier * 100 + k.alt}, ${k.rank}, ${isShort(k) ? 1 : 0})`
	);
	const score = (stage: number) => `${stage * 1000} + q.base + MAX(s.rank, q.rank) * 10 AS score`;
	const byKey = [
		`SELECT s.word_id, s.standing, ${score(0)}, 0 AS len FROM q CROSS JOIN search_keys AS s ON s.key = q.key`
	];
	if (options.prefix !== false) {
		const prefix = `SELECT s.word_id, s.standing, ${score(1)}, length(s.key) AS len FROM q CROSS JOIN search_keys AS s`;
		const range = 's.key >= q.key AND s.key < q.hi';
		if (plan.keys.some((k) => !isShort(k))) byKey.push(`${prefix} ON q.short = 0 AND ${range}`);
		if (plan.keys.some(isShort)) {
			byKey.push(
				`${prefix} INDEXED BY search_keys_short ON q.short = 1 AND ${range} AND length(s.key) <= ${SHORT_KEY}`
			);
		}
	}

	const match = options.substring === false ? null : ftsMatch(plan.texts);
	const matched = match === null ? '' : bind(match);
	// `search_text` gives its rows in their order, which is the order of standing: the first of them
	// are the best.
	const byText = (set: WordSet | null | undefined) =>
		`SELECT * FROM (SELECT rowid % ${TEXT_SPAN} AS word_id, rowid / ${TEXT_SPAN} AS standing, 2000 AS score, length(text) AS len
			FROM search_text WHERE search_text MATCH ${matched}${set ? ` AND ${within('rowid', set, TEXT_SPAN)}` : ''} ORDER BY rowid LIMIT ${SUBSTRING_CAP})`;

	const asked = [
		options.set ? within('standing', options.set) : '',
		options.rejected === false ? `NOT (${REJECTED})` : ''
	].filter((condition) => condition !== '');
	const order = `best / 1000, ${REJECTED}, best, standing, letters, word_id`;
	const union = (parts: readonly string[]) => parts.join('\nUNION ALL\n');
	const keys = `WITH q (key, hi, base, rank, short) AS (VALUES ${rows.join(', ')})`;
	return {
		sql: `${keys}
SELECT w.id, w.doc, m.best AS score, ${senseOf('w.id')} AS gist
FROM (SELECT word_id, standing, MIN(score) AS best, MIN(len) AS letters FROM (
${union(match === null ? byKey : [...byKey, byText(options.set)])}
)${asked.length > 0 ? ` WHERE ${asked.join(' AND ')}` : ''} GROUP BY word_id ORDER BY ${order} LIMIT ${limit + 1} OFFSET ${offset}) AS m
CROSS JOIN words AS w ON w.id = m.word_id ORDER BY ${order}`,
		countSql: `${keys}
SELECT standing / ${SET_SPAN} AS part, COUNT(DISTINCT word_id) AS n FROM (
${union(match === null ? byKey : [...byKey, `SELECT * FROM (${union(SETS.map(byText))})`])}
)${options.rejected === false ? ` WHERE NOT (${REJECTED})` : ''} GROUP BY part`,
		params,
		limit,
		offset,
		plan
	};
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
