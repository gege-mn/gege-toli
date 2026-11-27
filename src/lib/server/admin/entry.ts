import { toScript } from '@gege-mn/mongol-bichig';
import type { SessionUser } from '../../session.ts';
import { KINDS, POS, type Kind, type Pos, type Word } from '../../words.ts';
import { getEntry } from '../entries.ts';
import { listSuggestions, type Proposal } from '../editorial/index.ts';
import { needsSecondEditor } from '../policy.ts';
import { namesOf, type Name } from './people.ts';

// The editor's direct actions on an entry: what the page shows, and the edit
// form read back into a proposal.

export interface Waiting {
	id: number;
	kind: 'new' | 'edit' | 'split';
	/** The editor who accepted it, waiting for a second. */
	by: number | null;
	acceptStatus: string | null;
	at: string;
}

export interface EntryAdmin {
	word: Word;
	version: number;
	/** A change by this editor waits for a second editor: the entry is ruled and they are not the owner. */
	needsSecond: boolean;
	/** Changes to it accepted by one editor and waiting for a second. */
	waiting: Waiting[];
	/** Its live suggestions, of anyone, not yet waiting for a second. */
	open: number;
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
		acceptStatus: s.acceptStatus,
		at: s.decidedAt ?? s.updatedAt
	}));
	return {
		word: entry.word,
		version: entry.version,
		needsSecond: needsSecondEditor(entry.word.status, viewer),
		waiting,
		open: open.items.length,
		names: await namesOf(db, [...waiting.map((w) => w.by), entry.word.review?.by])
	};
}

/** The edit form's fields as the page fills them from an entry. */
export function formOf(word: Word): Record<string, string> {
	return {
		roman: word.roman,
		cyrillic: word.cyrillic.join('\n'),
		kind: word.kind,
		pos: word.pos ?? '',
		misspellings: (word.misspellings ?? []).map((m) => m.roman).join('\n'),
		unstableN: word.unstableN ? 'on' : '',
		status: word.status === 'rejected' ? 'proposed' : word.status
	};
}

const lines = (text: string | undefined) =>
	(text ?? '')
		.split(/[\n,;]+/)
		.map((s) => s.trim())
		.filter(Boolean);

const spell = (roman: string): string | null => {
	try {
		const s = toScript(roman);
		return s === '' ? null : s;
	} catch {
		return null;
	}
};

/**
 * The edit form back into a proposal: the romanization spells the bichig (so
 * no one types invisible characters into a form), one Cyrillic spelling a
 * line, misspellings as romanizations. The domain checks the rest.
 */
export function proposalFromForm(f: Record<string, string>): {
	proposal: Proposal | null;
	problems: string[];
} {
	const problems: string[] = [];
	const roman = (f.roman ?? '').trim();
	const bichig = spell(roman);
	if (!bichig) problems.push('the romanization does not spell a word');
	const cyrillic = lines(f.cyrillic).map((c) => c.toLocaleLowerCase('mn'));
	if (cyrillic.length === 0) problems.push('at least one Cyrillic spelling');
	const kind = f.kind as Kind;
	if (!(KINDS as readonly string[]).includes(kind)) problems.push('bad kind');
	const pos = (f.pos ?? '') === '' ? undefined : (f.pos as Pos);
	if (pos !== undefined && !(POS as readonly string[]).includes(pos)) problems.push('bad pos');
	const misspellings: { roman: string; bichig: string }[] = [];
	for (const m of lines(f.misspellings)) {
		const b = spell(m);
		if (!b) problems.push(`the misspelling ${m} does not spell a word`);
		else if (!misspellings.some((x) => x.bichig === b)) misspellings.push({ roman: m, bichig: b });
	}
	misspellings.sort((a, b) => (a.bichig < b.bichig ? -1 : a.bichig > b.bichig ? 1 : 0));
	if (problems.length > 0 || !bichig) return { proposal: null, problems };
	return {
		proposal: {
			lang: 'mn',
			bichig,
			roman,
			cyrillic: [...new Set(cyrillic)],
			kind,
			...(pos ? { pos } : {}),
			...(misspellings.length > 0 ? { misspellings } : {}),
			...(f.unstableN ? { unstableN: true as const } : {})
		},
		problems
	};
}
