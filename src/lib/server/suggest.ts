import { capQuery } from '../search/fold.ts';
import { cut } from './definitions.ts';
import { find, nearWords, type Hit, type MatchKind } from './search.ts';

export const SUGGEST_LIMIT = 10;
/** A minute in the browser, five in the data centre: words change slowly, keystrokes do not. */
export const SUGGEST_CACHE = 'public, max-age=60, s-maxage=300';
/** How much of a first sense a suggestion shows. */
const SHORT_GIST = 60;

/** One suggestion, short: what the box shows and where it leads. */
export type Suggestion = Pick<
	Hit,
	'id' | 'bichig' | 'roman' | 'names' | 'short' | 'en' | 'gist'
> & {
	/** The headword. */
	cyrillic: string;
	match: MatchKind;
	/** The form the query matched, when it is not the headword: an abbreviation, a misspelling. */
	text?: string;
};

function suggestion({ match, cyrillic: [cyrillic], ...hit }: Hit): Suggestion {
	const { id, bichig, roman, names, short, en, gist } = hit;
	return {
		id,
		bichig,
		roman,
		cyrillic,
		names,
		short,
		en,
		match: match.kind,
		text: match.kind === 'headword' || match.text === cyrillic ? undefined : match.text,
		gist: gist && cut(gist, SHORT_GIST)
	};
}

/**
 * Suggestions as a query is typed: live entries matched exactly or by prefix, never by
 * substring unless asked and never counted, so that a keystroke that finds something is one
 * statement of two index range reads per key at most.
 */
export const suggestions = async (
	db: D1Database,
	q: string,
	{ substring = false } = {}
): Promise<Suggestion[]> =>
	(await find(db, capQuery(q), { limit: SUGGEST_LIMIT, substring, rejected: false })).map(
		suggestion
	);

export interface Suggested {
	items: Suggestion[];
	/** When nothing matches: the words that start as the query does, and how much of it they have. */
	near?: { q: string; items: Suggestion[] };
}

/**
 * What the search field shows: the entries that start with the query, else those with it inside
 * them or, when nothing matches, the closest words.
 */
export async function suggest(db: D1Database, q: string): Promise<Suggested> {
	let items = await suggestions(db, q);
	if (items.length === 0) items = await suggestions(db, q, { substring: true });
	if (items.length > 0) return { items };
	const near = await nearWords(db, capQuery(q), { limit: SUGGEST_LIMIT });
	return near ? { items, near: { q: near.q, items: near.hits.map(suggestion) } } : { items };
}
