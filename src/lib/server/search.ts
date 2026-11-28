import {
	classify,
	foldBichig,
	foldCyrillic,
	foldLoose,
	foldRoman,
	type Script
} from '../search/fold.ts';
import {
	keyedForms,
	RANKS,
	romanScript,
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
	type SearchOptions,
	type SearchRow,
	type Stage
} from '../search/sql.ts';
import type { Status, Word } from '../words.ts';

/** How an entry matched: a rank of `RANKS`, or `substring` for the query found inside it. */
export type MatchKind = Rank | 'substring';

export interface HitMatch {
	kind: MatchKind;
	stage: Stage;
	/** Only a folded form matched: bichig without its FVS and MVS, or romanization folded. */
	folded: boolean;
	field: Field['field'];
	/** The entry's form the query matched: a Cyrillic spelling, the bichig, the romanization, or a misspelling. */
	text: string;
	/** The misspelling the query was, for "did you mean". */
	misspelling?: { bichig: string; roman: string };
}

export interface Hit {
	id: number;
	bichig: string;
	roman: string;
	cyrillic: string[];
	status: Status;
	replacedBy?: number;
	match: HitMatch;
}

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
}

const RANK_INDEX = Object.fromEntries(RANKS.map((r, i) => [r, i])) as Record<Rank, number>;

function keyedField(word: Word, plan: QueryPlan, row: SearchRow): Field | null {
	const m = decodeScore(row.score);
	if (m.rank === null) return null;
	const want = RANK_INDEX[m.rank];
	const keys = plan.keys.filter((k) => k.tier === m.tier && k.alt === m.alt);
	for (const f of keyedForms(word)) {
		for (const k of keys) {
			const hit = m.stage === 'exact' ? f.key === k.key : f.key.startsWith(k.key);
			if (hit && Math.max(f.rank, k.rank) === want) return f.of;
		}
	}
	return null;
}

function substringField(word: Word, plan: QueryPlan): Field | null {
	const has = (form: string) => plan.texts.some((t) => form.includes(t));
	const c = word.cyrillic.findIndex((s) => has(foldCyrillic(s)) || has(foldLoose(s)));
	if (c >= 0) return { field: 'cyrillic', index: c };
	if (has(foldBichig(word.bichig))) return { field: 'bichig' };
	if (has(foldRoman(word.roman))) return { field: 'roman' };
	const m = (word.misspellings ?? []).findIndex(
		(x) => has(foldBichig(x.bichig)) || has(foldRoman(x.roman))
	);
	return m >= 0 ? { field: 'misspelling', index: m } : null;
}

function toHit(row: SearchRow, plan: QueryPlan): Hit {
	const word = JSON.parse(row.doc) as Word;
	const m = decodeScore(row.score);
	const kind: MatchKind = m.rank ?? 'substring';
	const of =
		(m.rank === null ? substringField(word, plan) : keyedField(word, plan, row)) ??
		({ field: 'cyrillic', index: 0 } as const);
	let field: Field['field'] = of.field;
	let text: string;
	let misspelling: HitMatch['misspelling'];
	if (kind === 'roman' || (kind === 'substring' && of.field === 'roman')) {
		field = 'roman';
		text = word.roman;
	} else if (kind === 'bichig' || of.field === 'bichig') {
		field = 'bichig';
		text = word.bichig;
	} else if (of.field === 'misspelling') {
		const x = word.misspellings?.[of.index] ?? { bichig: word.bichig, roman: word.roman };
		misspelling = { bichig: x.bichig, roman: x.roman };
		text = plan.script === 'bichig' ? x.bichig : x.roman;
	} else {
		text = word.cyrillic[of.field === 'cyrillic' ? of.index : 0] ?? word.cyrillic[0];
	}
	const hit: Hit = {
		id: word.id,
		bichig: word.bichig,
		roman: word.roman,
		cyrillic: word.cyrillic,
		status: word.status,
		match: { kind, stage: m.stage, folded: m.tier === 1, field, text }
	};
	if (misspelling) hit.match.misspelling = misspelling;
	if (word.replacedBy !== undefined) hit.replacedBy = word.replacedBy;
	return hit;
}

async function run(db: D1Database, q: string, options: SearchOptions, count = false) {
	const query = searchQuery(q, options);
	if (query === null) return null;
	const rows = db.prepare(query.sql).bind(...query.params);
	if (!count) {
		const { results } = await rows.all<SearchRow>();
		return { query, total: null, ...page(results, query.limit) };
	}
	const [found, counted] = await db.batch<SearchRow & { n: number }>([
		rows,
		db.prepare(query.countSql).bind(...query.params)
	]);
	const total = Math.min(counted.results[0]?.n ?? 0, MAX_COUNT);
	return { query, total, ...page(found.results, query.limit) };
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
	const found = await run(db, q, options, true);
	if (found === null) {
		return {
			q,
			script: null,
			hits: [],
			offset: 0,
			limit: 0,
			hasMore: false,
			nextOffset: null,
			total: 0
		};
	}
	const { query, rows, more } = found;
	const next = query.offset + query.limit;
	return {
		q,
		script: query.plan.script,
		hits: rows.map((r) => toHit(r, query.plan)),
		offset: query.offset,
		limit: query.limit,
		hasMore: more,
		nextOffset: more && next <= MAX_OFFSET ? next : null,
		// Never fewer than the pages shown so far.
		total: Math.max(found.total ?? 0, query.offset + rows.length + (more ? 1 : 0))
	};
}

/** The ranks a spelling address accepts: the word as written, never a guess. */
const SPELLING: Record<'cyrillic' | 'bichig', readonly MatchKind[]> = {
	cyrillic: ['headword', 'spelling'],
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
 * The entries a spelling names exactly, for `/s/[spelling]`: a Cyrillic spelling, a bichig
 * spelling, or a romanization, which is turned into script and compared as bichig (or a
 * misspelling of one, which names its word). Loose Cyrillic, bichig without its FVS and MVS,
 * and Latin read as Cyrillic are not exact.
 */
export async function lookupSpelling(db: D1Database, text: string): Promise<Spelling> {
	const typed = classify(text);
	const q = typed === 'latin' ? romanScript(text) : text;
	const script = typed === 'latin' ? 'bichig' : typed;
	if (script === null || q === '') return { hits: [], redirect: null };
	const found = await run(db, q, { prefix: false, substring: false, limit: MAX_LIMIT });
	if (!found) return { hits: [], redirect: null };
	const hits = found.rows
		.map((r) => toHit(r, found.query.plan))
		.filter((h) => !h.match.folded && SPELLING[script].includes(h.match.kind));
	const ids = new Set(hits.map((h) => h.id));
	const choices = hits.filter(
		(h) => h.status !== 'rejected' || h.replacedBy === undefined || !ids.has(h.replacedBy)
	);
	return { hits, redirect: choices.length === 1 ? choices[0].id : null };
}
