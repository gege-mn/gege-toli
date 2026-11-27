// The plain data the editorial pages are given, shared by their server loads and components.

import type { Contributor } from '../contributors.ts';
import type { Status } from '../words.ts';

/** How a page names a person: their name, or null to be shown by number. */
export interface PersonView {
	id: number;
	name: Contributor['name'] | null;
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
