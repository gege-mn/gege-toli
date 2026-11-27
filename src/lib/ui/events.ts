import type { Field } from '#lib/diff.ts';
import type { EventType } from '#lib/events/event.ts';
import { m } from '#lib/paraglide/messages.js';
import type { IconName } from './icons.ts';
import type { Message } from './words.ts';

/** What each kind of event is called, wherever events are listed. */
export const EVENT_LABEL: Readonly<Record<EventType, Message>> = {
	'word.import': m.log_typeImport,
	'word.create': m.log_typeCreate,
	'word.edit': m.log_typeEdit,
	'word.split': m.log_typeSplit,
	'suggestion.open': m.log_typeOpen,
	'suggestion.propose': m.log_typePropose,
	'suggestion.accept': m.log_typeAccept,
	'suggestion.reject': m.log_typeReject,
	'suggestion.withdraw': m.log_typeWithdraw,
	'role.change': m.log_typeRole,
	rollback: m.log_typeRollback
};

export const EVENT_ICON: Readonly<Record<EventType, IconName>> = {
	'word.import': 'book',
	'word.create': 'plus',
	'word.edit': 'edit',
	'word.split': 'edit',
	'suggestion.open': 'suggest',
	'suggestion.propose': 'review',
	'suggestion.accept': 'done',
	'suggestion.reject': 'close',
	'suggestion.withdraw': 'arrow-left',
	'role.change': 'user',
	rollback: 'changes'
};

/** What each field of an entry is called in a list of changes. */
export const FIELD_LABEL: Readonly<Record<Field, Message>> = {
	bichig: m.history_fieldBichig,
	roman: m.history_fieldRoman,
	lang: m.history_fieldLang,
	cyrillic: m.history_fieldCyrillic,
	kind: m.history_fieldKind,
	pos: m.history_fieldPos,
	status: m.history_fieldStatus,
	misspellings: m.history_fieldMisspellings,
	unstableN: m.history_fieldUnstableN,
	review: m.history_fieldReview,
	replacedBy: m.history_fieldReplacedBy
};

/** The first characters of a hash, enough to tell it from its neighbours. */
export const shortHash = (hash: string) => hash.slice(0, 12);
