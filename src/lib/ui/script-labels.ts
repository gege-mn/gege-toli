// ScriptInput's words in the page's language. The tool is laid out across in
// every mode, so on the bichig site it speaks Cyrillic, which lies flat as it
// does.

import type { ScriptInputLabels } from '#lib/bichig/labels.ts';
import { m } from '#lib/paraglide/messages.js';
import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';

const SELECTOR: Record<string, string> = { '1': 'FVS1', '2': 'FVS2', '3': 'FVS3', '4': 'FVS4' };

/** The language ScriptInput is labelled in on a page of `locale`. */
export const scriptInputLocale = (locale: Locale = getLocale()): Locale =>
	isBichig(locale) ? SPOKEN : locale;

/** The linter's language for its findings. */
export const lintLocale = (locale: Locale = getLocale()) =>
	scriptInputLocale(locale) === 'en' ? 'en' : 'mn';

export function scriptInputLabels(locale: Locale = getLocale()): Partial<ScriptInputLabels> {
	const o = { locale: scriptInputLocale(locale) };
	return {
		label: m.scriptInput_label({}, o),
		modeGroup: m.scriptInput_modeGroup({}, o),
		modeRoman: m.scriptInput_modeRoman({}, o),
		modeKeyboard: m.scriptInput_modeKeyboard({}, o),
		romanInput: m.scriptInput_romanInput({}, o),
		romanHint: m.scriptInput_romanHint({}, o),
		romanNone: m.scriptInput_romanNone({}, o),
		romanError: (char, position) =>
			m.scriptInput_romanError({ char, position: String(position) }, o),
		helperGroup: m.scriptInput_helperGroup({}, o),
		helperKey: (key) =>
			key === '-'
				? m.scriptInput_helperMvs({}, o)
				: SELECTOR[key]
					? m.scriptInput_helperFvs({ key, selector: SELECTOR[key] }, o)
					: m.scriptInput_helperKey({ key }, o),
		keyboardInput: m.scriptInput_keyboardInput({}, o),
		keyboardHint: m.scriptInput_keyboardHint({}, o),
		layout: m.scriptInput_layout({}, o),
		layoutSystem: m.scriptInput_layoutSystem({}, o),
		preview: m.scriptInput_preview({}, o),
		previewAlt: (roman) => m.scriptInput_previewAlt({ roman }, o),
		previewEmpty: m.scriptInput_previewEmpty({}, o),
		romanization: m.scriptInput_romanization({}, o),
		codePoints: m.scriptInput_codePoints({}, o),
		checks: m.scriptInput_checks({}, o),
		clean: m.scriptInput_clean({}, o),
		severity: {
			error: m.scriptInput_error({}, o),
			warning: m.scriptInput_warning({}, o),
			info: m.scriptInput_info({}, o)
		},
		outsideScript: (cp) => m.scriptInput_outsideScript({ cp }, o),
		noRomanization: (cp) => m.scriptInput_noRomanization({ cp }, o),
		fix: m.scriptInput_fix({}, o),
		fixAll: m.scriptInput_fixAll({}, o),
		fixRemove: (from) => m.scriptInput_fixRemove({ from }, o),
		draft: m.scriptInput_draft({}, o),
		draftInput: m.scriptInput_draftInput({}, o),
		draftButton: m.scriptInput_draftButton({}, o),
		drafting: m.scriptInput_drafting({}, o),
		draftNone: m.scriptInput_draftNone({}, o),
		draftFailed: m.scriptInput_draftFailed({}, o),
		draftNotice: m.scriptInput_draftNotice({}, o),
		draftConfirm: m.scriptInput_draftConfirm({}, o),
		draftOthers: m.scriptInput_draftOthers({}, o),
		draftUse: (roman) => m.scriptInput_draftUse({ roman }, o),
		provenance: {
			lexicon: m.scriptInput_sourceReviewed({}, o),
			harvested: m.scriptInput_sourceLikely({}, o),
			toli: m.scriptInput_sourceLikely({}, o),
			guess: m.scriptInput_sourceGuess({}, o)
		},
		verbForm: m.scriptInput_verbForm({}, o)
	};
}
