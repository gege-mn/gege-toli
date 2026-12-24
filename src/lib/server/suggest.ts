import { capQuery } from '../search/fold.ts';
import { cut } from './definitions.ts';
import { find, type Hit, type MatchKind } from './search.ts';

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
 * substring and never counted, so that every keystroke is one statement of two index range
 * reads per key at most.
 */
export const suggestions = async (db: D1Database, q: string): Promise<Suggestion[]> =>
	(await find(db, capQuery(q), { limit: SUGGEST_LIMIT, substring: false, rejected: false })).map(
		suggestion
	);
