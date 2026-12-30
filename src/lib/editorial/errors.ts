// What went wrong with a post, field by field: the server turns the editorial domain's codes and
// problems (English, for logs and tests) into keys, and the page shows each key's message beside
// its field, in the page's language.

import { m } from '#lib/paraglide/messages.js';
import type { Message } from '#lib/ui/words.ts';

export type FieldName =
	| 'bichig'
	| 'cyrillic'
	| 'short'
	| 'en'
	| 'kind'
	| 'pos'
	| 'names'
	| 'misspellings'
	| 'evidence'
	| 'comment'
	| 'words'
	| 'code'
	| 'status'
	| 'confirm'
	| 'parts'
	| 'form';

export const ERROR_KEYS = [
	'required',
	'script',
	'roman',
	'unreadable',
	'cyrillic',
	'proper',
	'several',
	'variant',
	'short',
	'english',
	'held',
	'choose',
	'same',
	'twice',
	'isWord',
	'isMisspelling',
	'long',
	'both',
	'emptyPart',
	'unchanged',
	'duplicate',
	'stale',
	'forbidden',
	'state',
	'sameEditor',
	'notFound',
	'rate',
	'invalid',
	'confirm',
	'other',
	'draft',
	'inCyrillic',
	'repeats',
	'copied',
	'quotes'
] as const;
export type ErrorKey = (typeof ERROR_KEYS)[number];

export type FieldErrors = Partial<Record<FieldName, ErrorKey>>;

/** What a post about a suggestion is answered with when it is refused. */
export interface Refused {
	action?: string;
	/** The suggestion's number. */
	n?: number;
	errors?: FieldErrors;
}

/** Each problem the domain or the format names, by what it says, and the field it is about. */
const PROBLEMS: [RegExp, FieldName, ErrorKey][] = [
	[/in both parts/, 'parts', 'both'],
	[/bichig is not Mongolian script|missing bichig/, 'bichig', 'script'],
	[/roman does not spell bichig|missing roman/, 'bichig', 'roman'],
	[/lists this spelling as a misspelling/, 'bichig', 'isMisspelling'],
	[/cyrillic must be distinct Cyrillic names/, 'cyrillic', 'proper'],
	[/missing cyrillic|cyrillic must be/, 'cyrillic', 'cyrillic'],
	[/variantOf .*, which is another word/, 'cyrillic', 'variant'],
	[/short must be/, 'short', 'short'],
	[/en is a name in English/, 'en', 'english'],
	[/bad kind: a \w+ is several words/, 'kind', 'several'],
	[/bad kind|missing kind/, 'kind', 'choose'],
	[/bad pos/, 'pos', 'choose'],
	[/names are|a person or a body is not also|names of a people/, 'names', 'choose'],
	[/is within this one/, 'names', 'held'],
	[/is (variantOf|replaced by) this one/, 'status', 'held'],
	[/misspelling equal to the word/, 'misspellings', 'same'],
	[/misspellings must be distinct/, 'misspellings', 'twice'],
	[/misspelling .+ is entry \d+/, 'misspellings', 'isWord'],
	[/misspelling/, 'misspellings', 'roman'],
	[/^evidence is over/, 'evidence', 'long'],
	[/^comment is over/, 'comment', 'long'],
	[/^comment is required/, 'comment', 'required'],
	[/^(words|reason) is over/, 'words', 'long'],
	[/^reason is required/, 'words', 'required'],
	[/^the reason quotes the definition/, 'words', 'quotes'],
	[/"other" needs words/, 'words', 'other'],
	[/unknown reason code/, 'code', 'choose']
];

/** The field errors for the problems of an `invalid` refusal; what no field owns is the form's. */
export function problemErrors(problems: readonly string[]): FieldErrors {
	const out: FieldErrors = {};
	for (const problem of problems) {
		const text = problem.replace(/^(entry \d+: )?(new entry: |keep: |into: )?/, '');
		const found = PROBLEMS.find(([re]) => re.test(text));
		const [field, key] = found ? [found[1], found[2]] : (['form', 'invalid'] as const);
		out[field] ??= key;
	}
	if (Object.keys(out).length === 0) out.form = 'invalid';
	return out;
}

const CODES: Record<string, ErrorKey> = {
	forbidden: 'forbidden',
	'not-found': 'notFound',
	state: 'state',
	stale: 'stale',
	unchanged: 'unchanged',
	duplicate: 'duplicate',
	'same-editor': 'sameEditor',
	'too-large': 'long',
	limited: 'rate'
};

/** The field errors for any editorial refusal. */
export const refusalErrors = (code: string, problems: readonly string[]): FieldErrors =>
	code === 'invalid' ? problemErrors(problems) : { form: CODES[code] ?? 'invalid' };

const MESSAGES: Record<ErrorKey, Message> = {
	required: m.ed_errRequired,
	script: m.ed_errScript,
	roman: m.ed_errRoman,
	unreadable: m.ed_errUnreadable,
	cyrillic: m.ed_errCyrillic,
	proper: m.ed_errProper,
	several: m.ed_errSeveral,
	variant: m.ed_errVariant,
	short: m.ed_errShort,
	english: m.ed_errEnglish,
	held: m.ed_errHeld,
	choose: m.ed_errChoose,
	same: m.ed_errSame,
	twice: m.ed_errTwice,
	isWord: m.ed_errIsWord,
	isMisspelling: m.ed_errIsMisspelling,
	long: m.ed_errLong,
	both: m.ed_errBoth,
	emptyPart: m.ed_errEmptyPart,
	unchanged: m.ed_errUnchanged,
	duplicate: m.ed_errDuplicate,
	stale: m.ed_errStale,
	forbidden: m.ed_errForbidden,
	state: m.ed_errState,
	sameEditor: m.ed_errSameEditor,
	notFound: m.ed_errNotFound,
	rate: m.ed_errRate,
	invalid: m.ed_errInvalid,
	confirm: m.ed_errConfirm,
	other: m.ed_errOther,
	draft: m.ed_errDraft,
	inCyrillic: m.ed_errInCyrillic,
	repeats: m.ed_errRepeats,
	copied: m.ed_errCopied,
	quotes: m.ed_errQuotes
};

/** The message for an error key, or undefined for none. */
export const errorText = (key: ErrorKey | undefined): Message | undefined =>
	key ? MESSAGES[key] : undefined;
