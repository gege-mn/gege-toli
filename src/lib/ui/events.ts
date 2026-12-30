// What the lists of events and of changes call things, and an event made ready to be listed.

import type { Term } from '#lib/content/glossary.ts';
import type { FieldChange } from '#lib/diff.ts';
import { FIELD_NAME } from '#lib/editorial/words.ts';
import type { EventType } from '#lib/events/event.ts';
import type { EntryLink, EventView } from '#lib/history.ts';
import { m } from '#lib/paraglide/messages.js';
import type { FullName } from '#lib/people.ts';
import type { Role } from '#lib/session.ts';
import type { FIELDS, Origin } from '#lib/words.ts';
import type { Message, Words } from './words.ts';

/** What each kind of event is called, wherever events are listed. */
export const EVENT_LABEL: Readonly<Record<EventType, Message>> = {
	'word.import': m.log_imported,
	'word.create': m.log_typeCreate,
	'word.edit': m.log_typeEdit,
	'word.confirm': m.log_typeConfirm,
	'word.split': m.log_typeSplit,
	'definition.add': m.log_typeMeaningAdd,
	'definition.edit': m.log_typeMeaningEdit,
	'definition.remove': m.log_typeMeaningRemove,
	'suggestion.open': m.log_typeOpen,
	'suggestion.propose': m.log_typePropose,
	'suggestion.accept': m.log_typeAccept,
	'suggestion.reject': m.log_typeReject,
	'suggestion.withdraw': m.log_typeWithdraw,
	'role.change': m.log_typeRole,
	rollback: m.log_typeRollback
};

export type EntryField = Exclude<(typeof FIELDS)[number], 'id'>;

/** What each field of an entry is called in a list of changes. */
export const FIELD_LABEL: Readonly<Record<EntryField, Message>> = {
	...FIELD_NAME,
	status: m.ed_fieldStatus,
	reviews: m.history_reviewed
};

const language = (mn: string, en: string, roman: string) => ({ label: { 'mn-MN': mn, en }, roman });

/** The languages a person's name may come from. */
export const ORIGIN_TERMS: Readonly<Record<Origin, Pick<Term, 'label' | 'roman'>>> = {
	mn: language('монгол', 'Mongolian', 'mongγul'),
	bo: language('төвөд', 'Tibetan', 'töbed'),
	sa: language('санскрит', 'Sanskrit', 'san1skhrit'),
	kk: language('казах', 'Kazakh', 'qazaq'),
	mnc: language('манж', 'Manchu', 'manǰu'),
	zh: language('хятад', 'Chinese', 'qitad'),
	ru: language('орос', 'Russian', 'orus'),
	fa: language('перс', 'Persian', 'pērs'),
	ar: language('араб', 'Arabic', 'arab'),
	el: language('грек', 'Greek', 'γrēkh'),
	la: language('латин', 'Latin', 'latin'),
	sog: language('согд', 'Sogdian', 'soγda'),
	trk: language('түрэг', 'Turkic', 'türüγ')
};

export type People = Readonly<Record<number, { id: number; name: FullName | null }>>;
export type Entries = Readonly<Record<number, EntryLink>>;

type Who = { id: number; name?: FullName | null };
type Listed = { id: number; bichig: string; roman?: string; cyrillic: string };

/** One event as a line of a list: what happened, to what, by whom and when. */
export interface ListedEvent {
	id: number;
	at: string;
	type: EventType;
	/** Who did it; left out on a list of one person's work. */
	actor?: Who;
	entry?: Listed | null;
	/** Whom it was about: the person whose role changed, or whose changes were undone. */
	person?: Who | null;
	role?: { from: Role; to: Role } | null;
	suggestion?: number | null;
	/** What it changed in the entry, field by field. */
	changes?: readonly FieldChange[];
	/** What it changed in a definition of the entry. */
	definition?: EventView['definition'];
	/** The entry as it was left, every field it has. */
	state?: readonly FieldChange[];
	/** The code of what a suggestion was turned down for. */
	code?: string;
	/** Why, in the person's own words. */
	reason?: string | null;
	/** The other entry of a split. */
	split?: { label: Message; entry: Listed };
	/** Said in place of what its kind is called, leading elsewhere than to the event. */
	says?: { text: Words; href: string };
}

export const personIn = (people: People, id: number): Who => people[id] ?? { id, name: null };

const listedEntry = (entry: EntryLink | undefined): Listed | null =>
	entry
		? {
				id: entry.id,
				bichig: entry.bichig,
				roman: entry.roman,
				cyrillic: entry.cyrillic[0] ?? ''
			}
		: null;

function splitOf(event: EventView, entries: Entries): ListedEvent['split'] {
	const into = listedEntry(entries[event.into ?? 0]);
	if (into) return { label: m.history_splitInto, entry: into };
	const from = listedEntry(entries[event.from ?? 0]);
	return from ? { label: m.history_splitFrom, entry: from } : undefined;
}

/** An event of the log with its people and its entries by name. */
export const listed = (event: EventView, people: People, entries: Entries): ListedEvent => ({
	id: event.id,
	at: event.at,
	type: event.type,
	actor: personIn(people, event.actor),
	entry: listedEntry(entries[event.wordId ?? 0]),
	person: event.subject === null ? null : personIn(people, event.subject),
	role: event.role,
	suggestion: event.suggestionId,
	changes: event.changes,
	definition: event.definition,
	code: event.code,
	reason: event.reason,
	split: splitOf(event, entries)
});
