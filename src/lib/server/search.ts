import { cut } from '../cut.ts';
import { classify, type Script } from '../search/fold.ts';
import {
	keyedForms,
	RANKS,
	romanScript,
	textForms,
	type Field,
	type QueryPlan,
	type Rank
} from '../search/keys.ts';
import {
	decodeScore,
	MAX_COUNT,
	MAX_LIMIT,
	MAX_OFFSET,
	page,
	searchQuery,
	type Match,
	type SearchOptions,
	type SearchRow,
	type Stage
} from '../search/sql.ts';
import { SET_ORDER } from '../search/standing.ts';
import { SETS, type WordSet } from '../sets.ts';
import { summary, type EntryWithGist } from '../ui/entry.ts';
import type { Word } from '../words.ts';
import { GIST } from './definitions.ts';

/** How an entry matched: a rank of `RANKS`, or `substring` for the query found inside it. */
export type MatchKind = Rank | 'substring';

export interface HitMatch {
	kind: MatchKind;
	stage: Stage;
	/** Only a folded form matched: bichig without its FVS and MVS, or romanization folded. */
	folded: boolean;
	field: Field['field'];
	/** The entry's form the query matched, as the entry writes it. */
	text: string;
	/** The misspelling the query was, for "did you mean". */
	misspelling?: { bichig: string; roman: string };
}

export type Hit = EntryWithGist & { match: HitMatch };

export interface Results {
	q: string;
	script: Script | null;
	hits: Hit[];
	offset: number;
	limit: number;
	hasMore: boolean;
	/** The offset of the next page, or null when there is none that can be asked for. */
	nextOffset: number | null;
	/** How many entries match in all; `MAX_COUNT` or more means at least that many. */
	total: number;
	/** How many match in each set, as `total` counts them, whichever set was asked for. */
	sets: Record<WordSet, number>;
}

function keyedField(word: Word, plan: QueryPlan, m: Match): Field | undefined {
	const keys = plan.keys.filter((k) => k.tier === m.tier && k.alt === m.alt);
	return keyedForms(word).find((f) =>
		keys.some(
			(k) =>
				(m.stage === 'exact' ? f.key === k.key : f.key.startsWith(k.key)) &&
				RANKS[Math.max(f.rank, k.rank)] === m.rank
		)
	)?.of;
}

const substringField = (word: Word, plan: QueryPlan) =>
	textForms(word).find((f) => plan.texts.some((t) => f.text.includes(t)))?.of;

function toHit(row: SearchRow, plan: QueryPlan): Hit {
	const word = JSON.parse(row.doc) as Word;
	const m = decodeScore(row.score);
	const found = m.rank === null ? substringField(word, plan) : keyedField(word, plan, m);
	// A romanization is looked up in script, so what it found is the entry's bichig.
	const of: Field =
		m.rank === 'roman'
			? { field: 'roman', text: word.roman }
			: (found ?? { field: 'cyrillic', text: word.cyrillic[0] });
	const match: Pick<HitMatch, 'kind' | 'stage' | 'folded'> = {
		kind: m.rank ?? 'substring',
		stage: m.stage,
		folded: m.tier === 1
	};
	return {
		...summary(word),
		...(row.gist === null ? {} : { gist: cut(row.gist, GIST) }),
		match:
			of.field === 'misspelling'
				? { ...match, ...of, text: of.misspelling[plan.script === 'bichig' ? 'bichig' : 'roman'] }
				: { ...match, ...of }
	};
}

/** The first entries a query finds, without counting the rest: one statement. */
export async function find(db: D1Database, q: string, options: SearchOptions): Promise<Hit[]> {
	const query = searchQuery(q, options);
	if (query === null) return [];
	const { results } = await db
		.prepare(query.sql)
		.bind(...query.params)
		.all<SearchRow>();
	return page(results, query.limit).rows.map((r) => toHit(r, query.plan));
}

/** How many letters may come off the end of a query that found nothing. */
const NEAR_TRIES = 4;

/**
 * Words close to a query that found nothing: those that start as it starts, one
 * letter off its end at a time, down to two letters. A slip near the end of a
 * word is the commonest kind.
 */
export async function nearWords(
	db: D1Database,
	q: string,
	options: Pick<SearchOptions, 'limit' | 'set'>
): Promise<{ q: string; hits: Hit[] } | null> {
	const letters = [...q];
	for (let cut = 1; cut <= NEAR_TRIES && letters.length - cut >= 2; cut++) {
		const shorter = letters.slice(0, -cut).join('').trim();
		const hits = await find(db, shorter, { ...options, substring: false, rejected: false });
		if (hits.length > 0) return { q: shorter, hits };
	}
	return null;
}

/**
 * A page of results for a query in any script: exact matches, then prefixes, then (three
 * characters or more) the query inside an entry; rejected entries after the live ones of each.
 */
export async function search(
	db: D1Database,
	q: string,
	options: SearchOptions = {}
): Promise<Results> {
	const sets = Object.fromEntries(SETS.map((set) => [set, 0])) as Record<WordSet, number>;
	const query = searchQuery(q, options);
	if (query === null) {
		return {
			q,
			script: null,
			hits: [],
			offset: 0,
			limit: 0,
			hasMore: false,
			nextOffset: null,
			total: 0,
			sets
		};
	}
	const { sql, countSql, params, plan, offset, limit } = query;
	const [found, counted] = await db.batch<SearchRow & { part: number; n: number }>(
		[sql, countSql].map((statement) => db.prepare(statement).bind(...params))
	);
	const { rows, more } = page(found.results, limit);
	for (const { part, n } of counted.results) sets[SET_ORDER[part]] = Math.min(n, MAX_COUNT);
	const matches = options.set
		? sets[options.set]
		: Object.values(sets).reduce((sum, n) => sum + n, 0);
	const next = offset + limit;
	return {
		q,
		script: plan.script,
		hits: rows.map((r) => toHit(r, plan)),
		offset,
		limit,
		hasMore: more,
		nextOffset: more && next <= MAX_OFFSET ? next : null,
		// Never fewer than the pages shown so far.
		total: Math.max(Math.min(matches, MAX_COUNT), offset + rows.length + (more ? 1 : 0)),
		sets
	};
}

/** The ranks a spelling address accepts: the word as written, never a guess. */
const SPELLING: Record<'cyrillic' | 'bichig', readonly MatchKind[]> = {
	cyrillic: ['headword', 'spelling', 'short'],
	bichig: ['bichig', 'misspelling']
};

export interface Spelling {
	hits: Hit[];
	/**
	 * The one entry the spelling names, to redirect to; null when it names none or several. A
	 * rejected entry whose replacement is also a hit is not a choice of its own.
	 */
	redirect: number | null;
}

/**
 * The entries a spelling names exactly, for `/s/[spelling]`: a Cyrillic spelling, an
 * abbreviation, a bichig spelling, or a romanization, which is turned into script and compared
 * as bichig (or a misspelling of one, which names its word). Loose Cyrillic, bichig without its
 * FVS and MVS, and Latin read as Cyrillic are not exact.
 */
export async function lookupSpelling(db: D1Database, text: string): Promise<Spelling> {
	const typed = classify(text);
	const q = typed === 'latin' ? romanScript(text) : text;
	const script = typed === 'latin' ? 'bichig' : typed;
	if (script === null || q === '') return { hits: [], redirect: null };
	const found = await find(db, q, { prefix: false, substring: false, limit: MAX_LIMIT });
	const hits = found.filter((h) => !h.match.folded && SPELLING[script].includes(h.match.kind));
	const ids = new Set(hits.map((h) => h.id));
	const choices = hits.filter(
		(h) => h.status !== 'rejected' || h.replacedBy === undefined || !ids.has(h.replacedBy)
	);
	return { hits, redirect: choices.length === 1 ? choices[0].id : null };
}
