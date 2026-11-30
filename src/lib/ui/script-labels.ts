// ScriptInput's words in the page's language. On the bichig site what it
// shows is bichig, standing in columns; what it only says aloud is Cyrillic,
// as every accessible name there is, and so are the linter's and the
// converter's words under its Details.

import type { ScriptInputLabels } from '#lib/bichig/labels.ts';
import { m } from '#lib/paraglide/messages.js';
import { getLocale, isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';

const SELECTOR: Record<string, string> = { '1': 'FVS1', '2': 'FVS2', '3': 'FVS3', '4': 'FVS4' };

/** typepad's layouts, by the names the page gives them. */
const LAYOUT: Record<string, typeof m.scriptInput_layoutStandard> = {
	standard: m.scriptInput_layoutStandard,
	latin: m.scriptInput_layoutLatin,
	monkhgal: m.scriptInput_layoutMonkhgal
};

/** The language of what ScriptInput says aloud on a page of `locale`. */
const scriptInputLocale = (locale: Locale = getLocale()): Locale =>
	isBichig(locale) ? SPOKEN : locale;

/** The linter's language for its findings. */
export const lintLocale = (locale: Locale = getLocale()) =>
	scriptInputLocale(locale) === 'en' ? 'en' : 'mn';

export function scriptInputLabels(locale: Locale = getLocale()): Partial<ScriptInputLabels> {
	const labels = labelsIn(locale);
	return isBichig(locale) ? { ...labels, twin: labelsIn(SPOKEN) } : labels;
}

/** The words in `locale`; what is only said aloud, and the Details' findings, in its spoken language. */
function labelsIn(locale: Locale): Partial<ScriptInputLabels> {
	const o = { locale: scriptInputLocale(locale) };
	const v = { locale };
	return {
		label: m.scriptInput_label({}, v),
		modeGroup: m.scriptInput_modeGroup({}, o),
		modeRoman: m.scriptInput_modeRoman({}, v),
		modeKeyboard: m.scriptInput_modeKeyboard({}, v),
		romanInput: m.scriptInput_romanInput({}, v),
		romanHint: m.scriptInput_romanHint({}, v),
		romanNone: m.scriptInput_romanNone({}, v),
		romanError: (char, position) =>
			m.scriptInput_romanError({ char, position: String(position) }, v),
		helperGroup: m.scriptInput_helperGroup({}, o),
		helperKey: (key) =>
			key === '-'
				? m.scriptInput_helperMvs({}, o)
				: SELECTOR[key]
					? m.scriptInput_helperFvs({ key, selector: SELECTOR[key] }, o)
					: m.scriptInput_helperKey({ key }, o),
		marks: m.scriptInput_marks({}, o),
		markJoin: m.scriptInput_markJoin({}, o),
		markForm: m.scriptInput_markForm({}, o),
		marksHint: m.scriptInput_marksHint({}, v),
		problem: m.scriptInput_problem({}, v),
		details: m.scriptInput_details({}, v),
		keyboardInput: m.scriptInput_keyboardInput({}, v),
		keyboardHint: m.scriptInput_keyboardHint({}, v),
		layout: m.scriptInput_layout({}, v),
		layoutName: (id, name) => LAYOUT[id]?.({}, v) ?? name,
		layoutSystem: m.scriptInput_layoutSystem({}, v),
		preview: m.scriptInput_preview({}, v),
		previewAlt: (roman) => m.scriptInput_previewAlt({ roman }, o),
		previewEmpty: m.scriptInput_previewEmpty({}, o),
		romanization: m.scriptInput_romanization({}, v),
		codePoints: m.scriptInput_codePoints({}, v),
		checks: m.scriptInput_checks({}, v),
		clean: m.scriptInput_clean({}, v),
		severity: {
			error: m.scriptInput_error({}, o),
			warning: m.scriptInput_warning({}, o),
			info: m.scriptInput_info({}, o)
		},
		outsideScript: (cp) => m.scriptInput_outsideScript({ cp }, o),
		noRomanization: (cp) => m.scriptInput_noRomanization({ cp }, o),
		fix: m.scriptInput_fix({}, v),
		fixAll: m.scriptInput_fixAll({}, v),
		fixRemove: (from) => m.scriptInput_fixRemove({ from }, o),
		draft: m.scriptInput_draft({}, v),
		draftInput: m.scriptInput_draftInput({}, v),
		draftButton: m.scriptInput_draftButton({}, v),
		draftWaiting: m.scriptInput_draftWaiting({}, v),
		drafting: m.scriptInput_drafting({}, v),
		draftNone: m.scriptInput_draftNone({}, v),
		draftFailed: m.scriptInput_draftFailed({}, v),
		draftNotice: m.scriptInput_draftNotice({}, v),
		draftConfirm: m.scriptInput_draftConfirm({}, v),
		draftOthers: m.scriptInput_draftOthers({}, v),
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
