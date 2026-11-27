// The words for roles and for what an event did, on the contributors' pages.

import { ROLE_TERMS } from '#lib/content/glossary.ts';
import { textLocale } from '#lib/content/index.ts';
import { m } from '#lib/paraglide/messages.js';
import type { EventType } from '#lib/server/events.ts';
import { getLocale, isBichig } from '#lib/shell/locale.ts';
import { phrase } from '#lib/shell/text.ts';
import type { Role } from '#lib/session.ts';
import type { Message, Words } from '#lib/ui/words.ts';

/** A role's name: from the glossary, and in the script on the bichig site. */
export function roleLabel(role: Role): Words {
	const term = ROLE_TERMS[role];
	if (isBichig()) return { text: phrase(term.roman), twin: term.label['mn-MN'] };
	return term.label[textLocale(getLocale())];
}

/** What a contributor did, by the type of the event. The imports are never listed. */
export const EVENT_LABELS: Readonly<Record<Exclude<EventType, 'word.import'>, Message>> = {
	'word.create': m.info_evCreate,
	'word.edit': m.info_evEdit,
	'word.split': m.info_evSplit,
	'suggestion.open': m.info_evOpen,
	'suggestion.propose': m.info_evPropose,
	'suggestion.accept': m.info_evAccept,
	'suggestion.reject': m.info_evReject,
	'suggestion.withdraw': m.info_evWithdraw,
	'role.change': m.info_evRole,
	rollback: m.info_evRollback
};
