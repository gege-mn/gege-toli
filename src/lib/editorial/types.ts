// The plain data the editorial pages are given, shared by their server loads and components.

import type { FullName } from '../people.ts';
import type { Status } from '../words.ts';
import type { FieldDiff } from './diff.ts';

/** How a page names a person: their name, or null to be shown by number. */
export interface PersonView {
	id: number;
	name: FullName | null;
}

/** An entry, short, as a list shows it. */
export interface EntryLine {
	id: number;
	bichig: string;
	roman: string;
	cyrillic: string[];
	status: Status;
}

/** An entry that already has the bichig or a Cyrillic spelling of a new word. */
export interface Duplicate extends EntryLine {
	/** What it shares with the new word. */
	same: ('bichig' | 'cyrillic')[];
}

/** What a suggestion comes to, for the few words a list has for it. */
export interface Changes {
	/** The spelling it corrects, where the bichig itself changes. */
	was: { bichig: string; roman: string } | null;
	/** Cyrillic spellings it adds, those after a new word's first, or those a split takes away. */
	added: string[];
	removed: string[];
	/** What else it changes. */
	fields: FieldDiff['field'][];
	/** Brings back an entry that was turned down. */
	restores: boolean;
	/** The entry already says all of it. */
	nothing: boolean;
}
