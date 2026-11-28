// The words the editorial pages show for data: rejection reasons, suggestion states and kinds,
// each in the page's language.

import { REASONS } from '#lib/content/reasons.ts';
import { m } from '#lib/paraglide/messages.js';
import { isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { termLabel, termMeaning } from '#lib/ui/format.ts';
import type { Message, Words } from '#lib/ui/words.ts';

export function reasonWords(code: string | null): Words | null {
	const r = REASONS.find((r) => r.code === code);
	return r ? termLabel(r) : null;
}

export const reasonMeaning = (code: string): string | null => {
	const r = REASONS.find((r) => r.code === code);
	return r ? termMeaning(r) : null;
};

export const STATE_LABEL: Record<string, Message> = {
	open: m.ed_stateOpen,
	proposed: m.ed_stateProposed,
	pending: m.ed_statePending,
	accepted: m.ed_stateAccepted,
	rejected: m.ed_stateRejected,
	withdrawn: m.ed_stateWithdrawn
};

export const STATE_TONE = {
	open: 'neutral',
	proposed: 'info',
	pending: 'warn',
	accepted: 'ok',
	rejected: 'danger',
	withdrawn: 'neutral'
} as const satisfies Record<string, 'neutral' | 'info' | 'warn' | 'ok' | 'danger'>;

/** What the state means and what happens next, in a sentence. */
export const STATE_NEXT: Record<string, Message> = {
	open: m.ed_nextOpen,
	proposed: m.ed_nextProposed,
	pending: m.ed_nextPending,
	accepted: m.ed_nextAccepted,
	rejected: m.ed_nextRejected,
	withdrawn: m.ed_nextWithdrawn
};

export const KIND_LABEL: Record<string, Message> = {
	new: m.ed_kindNew,
	edit: m.ed_kindEdit,
	split: m.ed_kindSplit
};

/** A message for search engines and shared links: Cyrillic on the bichig site. */
export const seoText = (message: Message) =>
	isBichig() ? message({}, { locale: SPOKEN }) : message();

/** What a page says after an action brought the person back to it (`?done=`). */
export const DONE: Record<string, Message> = {
	sent: m.ed_doneSent,
	withdrawn: m.ed_doneWithdrawn,
	proposed: m.ed_doneProposed,
	accepted: m.ed_doneAccepted,
	pending: m.ed_donePending,
	rejected: m.ed_doneRejected,
	split: m.ed_doneSplit
};
