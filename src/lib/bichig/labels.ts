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
	keyboardInput: string;
	keyboardHint: string;
	layout: string;
	layoutSystem: string;
	layoutName: (id: string, name: string) => string;
	preview: string;
	previewAlt: (roman: string) => string;
	previewEmpty: string;
	romanization: string;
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
	draftButton: string;
	drafting: string;
	draftNone: string;
	draftFailed: string;
	draftNotice: string;
	draftConfirm: string;
	draftOthers: string;
	draftUse: (roman: string) => string;
	provenance: Record<Provenance, string>;
	verbForm: string;
};

const SELECTOR: Record<string, string> = { '1': 'FVS1', '2': 'FVS2', '3': 'FVS3', '4': 'FVS4' };

export const DEFAULT_LABELS: ScriptInputLabels = {
	label: 'Spelling in bichig',
	modeGroup: 'Type with',
	modeRoman: 'Romanization',
	modeKeyboard: 'Bichig keyboard',
	romanInput: 'Romanization',
	romanHint:
		'Type the word in Classical romanization, such as aγula. A hyphen joins a suffix (MVS); a digit 1–4 right after a letter picks its variant form (FVS1–4).',
	romanNone: 'This spelling has no romanization yet. Fix what the checks below name, or retype it.',
	romanError: (char, position) => `${char} (character ${position}) is not in the romanization.`,
	helperGroup: 'Letters and marks a Latin keyboard lacks',
	helperKey: (key) =>
		key === '-'
			? 'Insert a hyphen: suffix connector (MVS)'
			: SELECTOR[key]
				? `Insert ${key}: variant selector ${SELECTOR[key]}`
				: `Insert ${key}`,
	keyboardInput: 'Bichig',
	keyboardHint:
		'Keys type by their place on the keyboard. The hyphen key types the suffix connector (MVS).',
	layout: 'Keyboard layout',
	layoutSystem: 'My own keyboard',
	layoutName: (_id, name) => name,
	preview: 'As written',
	previewAlt: (roman) => `Bichig: ${roman}`,
	previewEmpty: 'Nothing typed yet.',
	romanization: 'Romanization',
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
	draft: 'Draft from Cyrillic',
	draftInput: 'Cyrillic word',
	draftButton: 'Draft',
	drafting: 'Drafting…',
	draftNone: 'No draft for this word.',
	draftFailed: 'The draft could not be made. Try again.',
	draftNotice:
		'This is a machine draft and is often wrong. Check it, correct it if needed, then confirm it.',
	draftConfirm: 'Confirm this spelling',
	draftOthers: 'Other readings',
	draftUse: (roman) => `Use ${roman}`,
	provenance: {
		lexicon: 'from a reviewed word list',
		harvested: 'from an unreviewed word list',
		toli: 'from an unreviewed dictionary list',
		guess: 'guessed, usually wrong'
	},
	verbForm: 'verb form: check with care'
};
