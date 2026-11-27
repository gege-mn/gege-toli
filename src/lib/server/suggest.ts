import { capQuery } from '../search/fold.ts';
import { search, type MatchKind } from './search.ts';

export const SUGGEST_LIMIT = 10;
/** A minute in the browser, five in the data centre: words change slowly, keystrokes do not. */
export const SUGGEST_CACHE = 'public, max-age=60, s-maxage=300';

/** One suggestion, short: what the box shows and where it leads. */
export interface Suggestion {
	id: number;
	bichig: string;
	roman: string;
	/** The headword. */
	cyrillic: string;
	match: MatchKind;
	/** The form the query matched, when it is not the headword: another spelling, a misspelling. */
	text?: string;
}

/**
 * Suggestions as a query is typed: live entries matched exactly or by prefix, never by
 * substring, so that every keystroke costs two index range reads per key at most.
 */
export async function suggestions(db: D1Database, q: string): Promise<Suggestion[]> {
	const { hits } = await search(db, capQuery(q), {
		limit: SUGGEST_LIMIT,
		substring: false,
		rejected: false
	});
	return hits.map((h) => {
		const s: Suggestion = {
			id: h.id,
			bichig: h.bichig,
			roman: h.roman,
			cyrillic: h.cyrillic[0],
			match: h.match.kind
		};
		if (h.match.kind !== 'headword' && h.match.text !== h.cyrillic[0]) s.text = h.match.text;
		return s;
	});
}
