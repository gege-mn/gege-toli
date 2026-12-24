import type { Hit, MatchKind } from '../server/search.ts';

/** The groups of a results page, in the order they are shown. */
export const GROUPS = ['headword', 'spelling', 'bichig', 'roman', 'loose', 'substring'] as const;
export type Group = (typeof GROUPS)[number];

export interface Grouped {
	/** The live entries a misspelling the query was belongs to: "did you mean". */
	didYouMean: Hit[];
	/** Each group's entries, those that share the form matched (homographs) side by side. */
	groups: { kind: Group; rows: Hit[][] }[];
	/** Rejected entries, whatever matched them, last. */
	rejected: Hit[];
}

const groupOf = (kind: MatchKind): Group | 'misspelling' =>
	kind === 'short' ? 'spelling' : kind === 'en' ? 'roman' : kind;

/** Sorts a page of hits for showing, keeping the server's order within each part. */
export function groupHits(hits: readonly Hit[]): Grouped {
	const didYouMean: Hit[] = [];
	const rejected: Hit[] = [];
	const byGroup = new Map<Group, Map<string, Hit[]>>();
	for (const hit of hits) {
		if (hit.status === 'rejected') {
			rejected.push(hit);
			continue;
		}
		const group = groupOf(hit.match.kind);
		if (group === 'misspelling') {
			didYouMean.push(hit);
			continue;
		}
		const rows = byGroup.get(group) ?? new Map<string, Hit[]>();
		byGroup.set(group, rows);
		// Entries that share a spelling are separate entries of one form: one row.
		const key = hit.match.field === 'bichig' ? hit.bichig : hit.match.text.toLowerCase();
		rows.set(key, [...(rows.get(key) ?? []), hit]);
	}
	const groups = GROUPS.filter((g) => byGroup.has(g)).map((kind) => ({
		kind,
		rows: [...(byGroup.get(kind)?.values() ?? [])]
	}));
	return { didYouMean, groups, rejected };
}
