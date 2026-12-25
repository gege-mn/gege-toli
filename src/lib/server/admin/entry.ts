import { parseRoman } from '../../bichig/roman.ts';
import {
	cleanCyrillic,
	cleanEnglish,
	isKind,
	isNames,
	isPos,
	kindOf,
	oneLine,
	POS_FIELDS
} from '../../editorial/form.ts';
import type { SessionUser } from '../../session.ts';
import type { Word } from '../../words.ts';
import { getEntry } from '../entries.ts';
import { listSuggestions, type Proposal } from '../editorial/index.ts';
import { confirmedByOthers, needsSecondEditor } from '../policy.ts';
import { namesOf, type Name } from './people.ts';

// The editor's direct actions on an entry: what the page shows, and the edit
// form read back into a proposal.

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
		at: s.decidedAt ?? s.updatedAt
	}));
	return {
		word: entry.word,
		version: entry.version,
		needsSecond: needsSecondEditor(entry.word, viewer),
		confirmed: confirmedByOthers(entry.word, viewer),
		mine: hasConfirmed(entry.word, viewer),
		waiting,
		open: open.items.length,
		names: await namesOf(db, [
			...waiting.map((w) => w.by),
			...(entry.word.reviews ?? []).map((r) => r.by)
		])
	};
}

const hasConfirmed = (word: Word, editor: SessionUser) =>
	word.status !== 'rejected' && word.reviews?.some((r) => r.by === editor.id) === true;

/** The edit form's fields as the page fills them from an entry for `editor`. */
export function formOf(word: Word, editor: SessionUser): Record<string, string> {
	return {
		roman: word.roman,
		cyrillic: word.cyrillic.join('\n'),
		short: (word.short ?? []).join('\n'),
		en: word.en ?? '',
		kind: word.kind,
		...(word.kind === 'name'
			? {}
			: Object.fromEntries(POS_FIELDS.map((name, i) => [name, word.pos?.[i] ?? '']))),
		names: word.names?.[0] ?? '',
		misspellings: (word.misspellings ?? []).map((m) => m.roman).join('\n'),
		unstableN: word.unstableN ? 'on' : '',
		confirm: hasConfirmed(word, editor) ? 'on' : ''
	};
}

/** One item a line, or between semicolons: a comma is part of an item. */
const lines = (text = '') =>
	text
		.split(/[\n;]+/)
		.map(oneLine)
		.filter(Boolean);

const spell = (roman: string): string | null => {
	const read = parseRoman(roman);
	return read.ok && read.script !== '' ? read.script : null;
};

/**
 * The edit form back into a proposal: the romanization spells the bichig (so
 * no one types invisible characters into a form), one Cyrillic spelling a
 * line, misspellings as romanizations. `names`, `short` and `en` are left out
 * when the form does not have them, and undefined when they are empty. The
 * domain checks the rest.
 */
export function proposalFromForm(f: Record<string, string>): {
	proposal: Proposal | null;
	problems: string[];
} {
	const problems: string[] = [];
	const roman = (f.roman ?? '').trim();
	const bichig = spell(roman);
	if (!bichig) problems.push('the romanization does not spell a word');
	const names = isNames(f.names) ? f.names : undefined;
	if (f.names && !names) problems.push('bad names');
	const kind = isKind(f.kind) ? kindOf(f.kind, lines(f.cyrillic), names) : undefined;
	if (!kind) problems.push('bad kind');
	const cyrillic = lines(f.cyrillic).map((c) => cleanCyrillic(c, kind === 'name'));
	if (cyrillic.length === 0) problems.push('at least one Cyrillic spelling');
	const posted = POS_FIELDS.map((name) => f[name]).filter(Boolean);
	const pos = kind === 'name' || kind === 'proverb' ? [] : [...new Set(posted.filter(isPos))];
	if (!posted.every(isPos)) problems.push('bad pos');
	const misspellings: { roman: string; bichig: string }[] = [];
	for (const m of lines(f.misspellings)) {
		const b = spell(m);
		if (!b) problems.push(`the misspelling ${m} does not spell a word`);
		else if (!misspellings.some((x) => x.bichig === b)) misspellings.push({ roman: m, bichig: b });
	}
	misspellings.sort((a, b) => (a.bichig < b.bichig ? -1 : a.bichig > b.bichig ? 1 : 0));
	const short = [...new Set(lines(f.short))];
	if (problems.length > 0 || !bichig || !kind) return { proposal: null, problems };
	return {
		proposal: {
			lang: 'mn',
			bichig,
			roman,
			cyrillic: [...new Set(cyrillic)],
			...('short' in f ? { short: short.length > 0 ? short : undefined } : {}),
			...('en' in f ? { en: cleanEnglish(f.en) || undefined } : {}),
			kind,
			...(pos.length > 0 ? { pos } : {}),
			...('names' in f ? { names: names ? [names] : undefined } : {}),
			...(misspellings.length > 0 ? { misspellings } : {}),
			...(f.unstableN ? { unstableN: true as const } : {})
		},
		problems
	};
}
