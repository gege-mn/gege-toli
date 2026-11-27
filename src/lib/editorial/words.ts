// The words the editorial pages show for data: glossary terms, rejection reasons, suggestion
// states and kinds, and people, each in the page's language.

import { REASONS, type Reason } from '#lib/content/reasons.ts';
import { KIND_TERMS, POS_TERMS, type Term } from '#lib/content/glossary.ts';
import { fullName } from '#lib/contributors.ts';
import { m } from '#lib/paraglide/messages.js';
import { numbered } from '#lib/shell/account.ts';
import { getLocale, isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { phrase } from '#lib/shell/text.ts';
import type { Message, Words } from '#lib/ui/words.ts';
import type { Kind, Pos } from '#lib/words.ts';
import type { PersonView } from './types.ts';

type Labelled = Pick<Term, 'label' | 'roman'> | Pick<Reason, 'label' | 'roman'>;

/** A glossary term or a reason's label: bichig with its Cyrillic twin, or the label across. */
export function termWords(term: Labelled): Words {
	if (isBichig()) return { text: phrase(term.roman), twin: term.label['mn-MN'] };
	return term.label[getLocale() === 'en' ? 'en' : 'mn-MN'];
}

export const kindWords = (kind: Kind) => termWords(KIND_TERMS[kind]);
export const posWords = (pos: Pos) => termWords(POS_TERMS[pos]);

export function reasonWords(code: string | null): Words | null {
	const r = REASONS.find((r) => r.code === code);
	return r ? termWords(r) : null;
}

export const reasonMeaning = (code: string): string | null => {
	const r = REASONS.find((r) => r.code === code);
	return r ? r.meaning[getLocale() === 'en' ? 'en' : 'mn-MN'] : null;
};

export const STATE_LABEL: Record<string, Message> = {
	open: m.ed_stateOpen,
	proposed: m.ed_stateProposed,
	pending: m.ed_statePending,
	accepted: m.ed_stateAccepted,
	rejected: m.ed_stateRejected,
	withdrawn: m.ed_stateWithdrawn
};

export const KIND_LABEL: Record<string, Message> = {
	new: m.ed_kindNew,
	edit: m.ed_kindEdit,
	split: m.ed_kindSplit
};

/**
 * A person as a page names them: their full name in the page's script, or the next one written,
 * or their number. A name is data: bichig stands with its Cyrillic twin when it has one.
 */
export function personWords(person: PersonView | undefined, id: number): Words {
	const name = person?.name;
	if (!name) return numbered(id);
	const cyr = name.cyrillic ? fullName(name.cyrillic) : undefined;
	const lat = name.latin ? fullName(name.latin) : undefined;
	const bichig = fullName(name.bichig);
	const locale = getLocale();
	if (locale === 'mn-Mong') return { text: bichig, twin: cyr ?? lat ?? numbered(id) };
	return (locale === 'en' ? (lat ?? cyr) : (cyr ?? lat)) ?? { text: bichig, twin: numbered(id) };
}

/** A message for search engines and shared links: Cyrillic on the bichig site. */
export const seoText = (message: Message) => (isBichig() ? message({}, { locale: SPOKEN }) : message());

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
