// The words the editorial pages show for data: rejection reasons, suggestion states and kinds,
// each in the page's language.

import { REASONS, type Reason, type ReasonCode } from '#lib/content/reasons.ts';
import type { DefinitionProposal } from '#lib/definitions.ts';
import { m } from '#lib/paraglide/messages.js';
import { isBichig, SPOKEN } from '#lib/shell/locale.ts';
import { termLabel, termMeaning } from '#lib/ui/format.ts';
import type { Message, Words } from '#lib/ui/words.ts';
import type { FieldDiff } from './diff.ts';

export function reasonWords(code: string | null): Words | null {
	const r = REASONS.find((r) => r.code === code);
	return r ? termLabel(r) : null;
}

export const reasonMeaning = (code: string): string | null => {
	const r = REASONS.find((r) => r.code === code);
	return r ? termMeaning(r) : null;
};

/** What a meaning is not turned down for: these are about a spelling. */
const OF_SPELLING: readonly ReasonCode[] = [
	'incorrect',
	'contradicts-confirmed',
	'not-a-word',
	'machine-generated'
];

/** The reasons there are to turn a suggestion of this kind down. */
export const reasonsFor = (kind: string): Reason[] =>
	REASONS.filter(({ code }) =>
		kind === 'definition' ? !OF_SPELLING.includes(code) : code !== 'wrong-meaning'
	);

export const STATE_LABEL: Record<string, Message> = {
	open: m.ed_stateOpen,
	proposed: m.ed_stateProposed,
	pending: m.ed_tabPending,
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

const KIND_LABEL: Record<string, Message> = {
	new: m.ed_kindNew,
	edit: m.ed_kindEdit,
	split: m.ed_kindSplit
};

/** What a suggestion asks for, in a word or two. */
export function kindOfSuggestion({ kind, proposal }: { kind: string; proposal: object }): Message {
	if (kind !== 'definition') return KIND_LABEL[kind];
	const { n, senses } = proposal as DefinitionProposal;
	if (n === undefined) return m.ed_kindMeaningNew;
	return senses.length === 0 ? m.ed_meaningOut : m.ed_kindMeaningEdit;
}

/** What each field of an entry is called where a suggestion changes it. */
export const FIELD_NAME: Record<FieldDiff['field'], Message> = {
	lang: m.language,
	bichig: m.ed_fieldBichig,
	roman: m.ed_fieldRoman,
	cyrillic: m.ed_fieldCyrillic,
	short: m.ed_fieldShort,
	en: m.ed_fieldEn,
	kind: m.ed_fieldKind,
	pos: m.ed_fieldPos,
	names: m.ed_fieldNames,
	code: m.ed_fieldCode,
	within: m.ed_fieldWithin,
	origin: m.ed_fieldOrigin,
	bearers: m.ed_fieldBearers,
	misspellings: m.ed_fieldMisspellings,
	unstableN: m.ed_fieldUnstableN,
	variantOf: m.ed_fieldVariantOf,
	replacedBy: m.ed_fieldReplacedBy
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
