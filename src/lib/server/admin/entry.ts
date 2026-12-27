import type { SessionUser } from '../../session.ts';
import type { Word } from '../../words.ts';
import { getEntry } from '../entries.ts';
import { listSuggestions } from '../editorial/index.ts';
import { confirmedByOthers, needsSecondEditor } from '../policy.ts';
import { namesOf, type Name } from './people.ts';

// The editor's direct actions on an entry: what the page shows of it.

export interface Waiting {
	id: number;
	kind: 'new' | 'edit' | 'split';
	/** The editor who accepted it, waiting for a second. */
	by: number | null;
	at: string;
}

export interface EntryAdmin {
	word: Word;
	version: number;
	/** Another editor has confirmed it, so a change by this one waits for a second editor. */
	needsSecond: boolean;
	/** Another editor has confirmed it. */
	confirmed: boolean;
	/** This editor has. */
	mine: boolean;
	/** Changes to it accepted by one editor and waiting for a second. */
	waiting: Waiting[];
	/** Its live suggestions, of anyone, not yet waiting for a second. */
	open: number[];
	names: Record<number, Name>;
}

export async function entryAdmin(
	db: D1Database,
	id: number,
	viewer: SessionUser
): Promise<EntryAdmin | null> {
	const entry = await getEntry(db, id);
	if (!entry) return null;
	const [pending, open] = await Promise.all([
		listSuggestions(db, { wordId: id, states: ['pending'] }, { limit: 50 }),
		listSuggestions(db, { wordId: id, states: ['open', 'proposed'] }, { limit: 100 })
	]);
	const waiting = pending.items.map((s) => ({
		id: s.id,
		kind: s.kind,
		by: s.decidedBy,
		at: s.decidedAt ?? s.updatedAt
	}));
	return {
		word: entry.word,
		version: entry.version,
		needsSecond: needsSecondEditor(entry.word, viewer),
		confirmed: confirmedByOthers(entry.word, viewer),
		mine: hasConfirmed(entry.word, viewer),
		waiting,
		open: open.items.map((s) => s.id),
		names: await namesOf(db, [
			...waiting.map((w) => w.by),
			...(entry.word.reviews ?? []).map((r) => r.by)
		])
	};
}

const hasConfirmed = (word: Word, editor: SessionUser) =>
	word.status !== 'rejected' && word.reviews?.some((r) => r.by === editor.id) === true;
