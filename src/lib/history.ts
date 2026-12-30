// What the pages that list events are given: plain, serializable data, made by
// src/lib/server/history.ts.

import type { Sense } from './definitions.ts';
import type { FieldChange } from './diff.ts';
import type { EventType } from './events/event.ts';
import type { Role } from './session.ts';
import type { Status } from './words.ts';

/** One event as the history, the changes and the log show it: plain, serializable data. */
export interface EventView {
	id: number;
	at: string;
	type: EventType;
	actor: number;
	wordId: number | null;
	suggestionId: number | null;
	subject: number | null;
	reason: string | null;
	prevHash: string;
	hash: string;
	/** What it changed in its entry, field by field, when it carries the entry's state. */
	changes?: FieldChange[];
	/** What it changed in a definition: no senses before for a new one, none after for one taken out. */
	definition?: { n: number; version: number; before: Sense[]; after: Sense[] };
	/** A split's new entry, or the entry a new one was split from. */
	into?: number;
	from?: number;
	/** A role change. */
	role?: { from: Role; to: Role };
	/** A rejected suggestion's reason code. */
	code?: string;
}

/** An entry as a link shows it. */
export interface EntryLink {
	id: number;
	bichig: string;
	roman: string;
	cyrillic: string[];
	status: Status;
}
