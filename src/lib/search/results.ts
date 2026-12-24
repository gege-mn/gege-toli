import type { Hit } from '../server/search.ts';

/** The most entries shown large; a query that names more is a list like any other. */
const LARGE = 6;

export interface Sorted {
	/** The entries a misspelling the query was belongs to: "did you mean". */
	meant: Hit[];
	/** The entries written just as asked, in any script. */
	exact: Hit[];
	/** The rest: those that begin so, sound so or have it inside. */
	others: Hit[];
	/** Rejected spellings, whatever matched them. */
	rejected: Hit[];
}

const asAsked = ({ match }: Hit) =>
	match.stage === 'exact' && !match.folded && !['loose', 'substring'].includes(match.kind);

/** Sorts a page of hits for showing, keeping the server's order within each part. */
export function sortHits(hits: readonly Hit[]): Sorted {
	const out: Sorted = { meant: [], exact: [], others: [], rejected: [] };
	for (const hit of hits) {
		if (hit.status === 'rejected') out.rejected.push(hit);
		else if (hit.match.kind === 'misspelling') out.meant.push(hit);
		else if (asAsked(hit) && out.exact.length < LARGE) out.exact.push(hit);
		else out.others.push(hit);
	}
	return out;
}
