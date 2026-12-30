// What the suggestions of a list come to, each in the few words its row has for it. A correction
// is read against the entry as it was when it was written, all of a list's in one query.

import type { Changes } from '../../editorial/types.ts';
import type { Word } from '../../words.ts';
import { all } from '../db.ts';
import { typesIn, WORD_EVENTS } from '../events.ts';
import { diffProposal, proposalOf, type Proposal, type SplitProposal } from './proposal.ts';
import type { Suggestion } from './suggestions.ts';

const versionKey = (word: number, version: number) => `${word}:${version}`;

/** The entries as the suggestions found them: version n of an entry is its nth word event. */
async function basesOf(db: D1Database, items: readonly Suggestion[]) {
	const keys = items.flatMap((s) =>
		s.kind === 'edit' && s.wordId !== null && s.baseVersion !== null
			? [versionKey(s.wordId, s.baseVersion)]
			: []
	);
	if (keys.length === 0) return new Map<string, Word>();
	const rows = await all<{ word_id: number; n: number; data: string }>(
		db,
		`SELECT word_id, n, data FROM (
			SELECT word_id, data, ROW_NUMBER() OVER (PARTITION BY word_id ORDER BY id) AS n
			FROM events
			WHERE word_id IN (SELECT value FROM json_each(?)) AND type IN ${typesIn(WORD_EVENTS)}
		) AS versions
		WHERE word_id || ':' || n IN (SELECT value FROM json_each(?))`,
		JSON.stringify([...new Set(items.map((s) => s.wordId))].filter((id) => id !== null)),
		JSON.stringify(keys)
	);
	return new Map(
		rows.map((r) => [versionKey(r.word_id, r.n), (JSON.parse(r.data) as { doc: Word }).doc])
	);
}

const NONE: Changes = {
	was: null,
	added: [],
	removed: [],
	fields: [],
	restores: false,
	nothing: false
};

export function changesOf(s: Suggestion, base: Word | undefined): Changes {
	if (s.kind === 'definition') return NONE;
	if (s.kind === 'split') return { ...NONE, added: (s.proposal as SplitProposal).into.cyrillic };
	if (s.kind === 'new') return { ...NONE, added: (s.proposal as Proposal).cyrillic.slice(1) };
	if (!base) return NONE;
	const changes: Changes = { ...NONE, restores: base.status === 'rejected' };
	for (const d of diffProposal(proposalOf(base), s.proposal as Proposal)) {
		if (d.change === 'same' || d.field === 'lang' || d.field === 'roman') continue;
		if (d.field === 'bichig') changes.was = { bichig: base.bichig, roman: base.roman };
		else if (d.field === 'cyrillic' && d.added.length + d.removed.length > 0) {
			changes.added = d.added;
			changes.removed = d.removed;
		} else changes.fields = [...changes.fields, d.field];
	}
	changes.nothing =
		!changes.restores &&
		changes.was === null &&
		changes.added.length + changes.removed.length + changes.fields.length === 0;
	return changes;
}

/** What each of the suggestions comes to, by its number. */
export async function changesIn(
	db: D1Database,
	items: readonly Suggestion[]
): Promise<Record<number, Changes>> {
	const bases = await basesOf(db, items);
	return Object.fromEntries(
		items.map((s) => [s.id, changesOf(s, bases.get(versionKey(s.wordId ?? 0, s.baseVersion ?? 0)))])
	);
}
