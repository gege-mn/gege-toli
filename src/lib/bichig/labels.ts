import type { Provenance } from '@gege-mn/gege-converter';
import type { Severity } from '@gege-mn/gege-linter';
import type { RomanKey } from './roman';

/** Every string ScriptInput shows or announces. Pages pass translations; English is the default. */
export type ScriptInputLabels = {
	label: string;
	modeGroup: string;
	modeRoman: string;
	modeKeyboard: string;
	romanInput: string;
	romanHint: string;
	romanNone: string;
	romanError: (char: string, position: number) => string;
	helperGroup: string;
	helperKey: (key: RomanKey) => string;
	/** The button that shows the suffix connector and the variant selectors (read out only). */
	marks: string;
	/** The key that shows the letters of loanwords and the variant selectors (read out only). */
	moreKeys: string;
	/** The space bar and the backspace of the drawn keyboard (read out only). */
	space: string;
	erase: string;
	/** The caption under the suffix connector's key. */
	markJoin: string;
	/** The caption under a variant selector's key. */
	markForm: string;
	/** What the connector and the selectors do, under Details. */
	marksHint: string;
	/** Under the field when a check found something, where its words cannot be shown. */
	problem: string;
	details: string;
	keyboardInput: string;
	keyboardHint: string;
	layout: string;
	layoutSystem: string;
	layoutName: (id: string, name: string) => string;
	codePoints: string;
	checks: string;
	clean: string;
	severity: Record<Severity, string>;
	outsideScript: (cp: string) => string;
	noRomanization: (cp: string) => string;
	fix: string;
	fixAll: string;
	fixChange: (from: string, to: string) => string;
	fixRemove: (from: string) => string;
	draft: string;
	draftInput: string;
	/** Under the draft while there is no Cyrillic to make it from. */
	draftWaiting: string;
	drafting: string;
	draftNone: string;
	draftFailed: string;
	draftNotice: string;
	draftConfirm: string;
	draftOthers: string;
	draftUse: (roman: string) => string;
	provenance: Record<Provenance, string>;
	verbForm: string;
	/** Where the words shown are bichig: their Cyrillic, which screen readers are given. */
	twin?: Partial<Omit<ScriptInputLabels, 'twin'>>;
};

/** The labels that are words alone, with nothing to be put into them. */
export type PlainLabel = {
	[K in keyof ScriptInputLabels]-?: ScriptInputLabels[K] extends string ? K : never;
}[keyof ScriptInputLabels];

const SELECTOR: Record<string, string> = { '1': 'FVS1', '2': 'FVS2', '3': 'FVS3', '4': 'FVS4' };

export const DEFAULT_LABELS: ScriptInputLabels = {
	label: 'Spelling in bichig',
	modeGroup: 'Type with',
	modeRoman: 'Romanization',
	modeKeyboard: 'Bichig keyboard',
	romanInput: 'Romanization',
	romanHint: 'In Classical romanization, such as aγula.',
	romanNone: 'This spelling has no romanization yet. Fix what the checks below name, or retype it.',
	romanError: (char, position) => `${char} (character ${position}) is not in the romanization.`,
	helperGroup: 'Letters and marks a Latin keyboard lacks',
	helperKey: (key) =>
		key === '-'
			? 'Insert a hyphen: suffix connector (MVS)'
			: SELECTOR[key]
				? `Insert ${key}: variant selector ${SELECTOR[key]}`
				: `Insert ${key}`,
	marks: 'Suffix connector and variant forms',
	moreKeys: 'Letters of loanwords and variant forms',
	space: 'Space',
	erase: 'Erase the letter before',
	markJoin: 'suffix',
	markForm: 'form',
	marksHint:
		'A hyphen (-) joins a suffix (MVS). A digit 1–4 right after a letter picks its variant form (FVS1–4).',
	problem: 'Something in this spelling is wrong.',
	details: 'Details',
	keyboardInput: 'Bichig',
	keyboardHint: 'A real keyboard types it too, each letter in the same place.',
	layout: 'Keyboard layout',
	layoutSystem: 'My own keyboard',
	layoutName: (_id, name) => name,
	codePoints: 'Code points',
	checks: 'Checks',
	clean: 'No problems found.',
	severity: { error: 'Error', warning: 'Warning', info: 'Hint' },
	outsideScript: (cp) => `${cp} is not Mongolian script, so a spelling cannot hold it.`,
	noRomanization: (cp) => `${cp} has no romanization, so a spelling cannot hold it.`,
	fix: 'Fix',
	fixAll: 'Fix all',
	fixChange: (from, to) => `${from} → ${to}`,
	fixRemove: (from) => `remove ${from}`,
	draft: 'Write from Cyrillic',
	draftInput: 'Cyrillic word',
	draftWaiting: 'Write the Cyrillic first.',
	drafting: 'Drafting…',
	draftNone: 'No draft for this word.',
	draftFailed: 'The draft could not be made. Try again.',
	draftNotice:
		'This is a machine draft and is often wrong. Check it, correct it if needed, then confirm it.',
	draftConfirm: 'Confirm this spelling',
	draftOthers: 'Other readings',
	draftUse: (roman) => `Use ${roman}`,
	provenance: {
		lexicon: 'a reviewed spelling',
		harvested: 'a likely spelling',
		toli: 'a likely spelling',
		guess: 'a guess, often wrong'
	},
	verbForm: 'verb form: check with care'
};
