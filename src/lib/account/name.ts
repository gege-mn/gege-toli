// The name form's words and checks as the page shows them: which message goes
// next to which field, and the name as it will be shown.

import type { ScriptInputLabels } from '#lib/bichig/labels.ts';
import {
	fullName,
	NAME_PARTS,
	normalizePart,
	type Name,
	type NamePart,
	type Script
} from '#lib/contributors.ts';
import { m } from '#lib/paraglide/messages.js';
import { SCRIPT_ORDER } from '#lib/people.ts';
import type { NameError, NameField, NameValues } from '#lib/server/auth/names.ts';
import { getLocale, SPOKEN, type Locale } from '#lib/shell/locale.ts';
import { scriptInputLabels } from '#lib/ui/script-labels.ts';
import type { Message } from '#lib/ui/words.ts';

export type { NameError, NameField, NameValues };

export const PART_LABEL = {
	given: m.account_partGiven,
	middle: m.account_partMiddle,
	father: m.account_partFather,
	family: m.account_partFamily
} as const satisfies Record<(typeof NAME_PARTS)[number], Message>;

export const SCRIPT_LABEL = {
	bichig: m.account_inBichig,
	cyrillic: m.account_inCyrillic,
	latin: m.account_inLatin
} as const satisfies Record<Script, Message>;

const WRONG_SCRIPT: Record<Script, Message> = {
	bichig: m.account_errorBichig,
	cyrillic: m.account_errorCyrillic,
	latin: m.account_errorLatin
};

/** What is wrong with one field, if anything; a missing father's or family name shows at the father's. */
export function fieldError(errors: readonly NameError[], field: NameField): Message | undefined {
	const [script, part] = field.split('.') as [Script, string];
	for (const e of errors) {
		if ('field' in e && e.field === field) {
			if (e.code === 'missing')
				return part === 'father' ? m.account_errorMissingFather : m.account_errorMissing;
			if (e.code === 'too-long') return m.account_errorTooLong;
			return WRONG_SCRIPT[script];
		}
		if (e.code === 'father-or-family' && e.script === script && part === 'father') {
			return m.account_errorFatherOrFamily;
		}
	}
	return undefined;
}

/** What is wrong with the name as a whole, rather than with one field. */
export function nameError(errors: readonly NameError[]): Message | undefined {
	if (errors.some((e) => e.code === 'parts-differ')) return m.account_errorPartsDiffer;
	if (errors.some((e) => e.code === 'invalid')) return m.account_errorInvalid;
	return undefined;
}

/** The name in one script as it would be written out, or '' when nothing is typed in it. */
export function fullIn(values: NameValues, script: Script): string {
	const name = Object.fromEntries(
		NAME_PARTS.map((p) => [p, normalizePart(script, values[`${script}.${p}`])]).filter(
			([, v]) => v !== ''
		)
	) as unknown as Name;
	return fullName(name);
}

/** The name as the pages of this language show it: in its own script first, then the others. */
export function shownIn(
	values: NameValues,
	locale: string = getLocale()
): { script: Script; text: string } | undefined {
	return (SCRIPT_ORDER[locale] ?? SCRIPT_ORDER.en)
		.map((script) => ({ script, text: fullIn(values, script) }))
		.find(({ text }) => text !== '');
}

/** The bichig field's own words in the page's language, its legend `label`. */
export function nameInputLabels(
	label: Message,
	locale: Locale = getLocale()
): Partial<ScriptInputLabels> {
	const labels = scriptInputLabels(locale);
	const twin = labels.twin && { ...labels.twin, label: label({}, { locale: SPOKEN }) };
	return { ...labels, label: label({}, { locale }), ...(twin ? { twin } : {}) };
}

/**
 * Where the scripts differ in their parts, what is wrong at this field: a part the bichig has is
 * missing in the Cyrillic or the Latin that the rest is written in, or stands in the Latin alone.
 */
export function differingPart(values: NameValues, field: NameField): Message | undefined {
	const [script, part] = field.split('.') as [Script, NamePart];
	const has = (script: Script, of = part) => values[`${script}.${of}`].trim() !== '';
	if (script === 'bichig') return undefined;
	if (has(script)) {
		const alone = script === 'latin' && !has('cyrillic') && !has('bichig');
		return alone ? m.account_errorOnlyHere : undefined;
	}
	const used = NAME_PARTS.some((one) => has(script, one));
	return used && has('bichig') ? m.account_errorAlsoHere : undefined;
}
