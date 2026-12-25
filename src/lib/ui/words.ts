// What the components are given to say. In the bichig site every word shown
// is bichig, and a screen reader is given its Cyrillic twin instead (few voice
// the script); elsewhere a word is just a string.
//
//   label={m.close}                     a message without inputs
//   label={say(m.pageNumber, { page })} a message with inputs
//   label="Батболд"                     data, shown as it is

import { isBichig, SPOKEN, type Locale } from '#lib/shell/locale.ts';

type Options = { locale?: Locale };

/** A Paraglide message that takes no inputs. */
export type Message = (inputs?: Record<string, never>, options?: Options) => string;

/** Words to show: a string, or bichig with the Cyrillic a screen reader is given. */
export type Words = string | { text: string; twin: string };

export type Label = Words | Message;

/** One of the things a field has to choose from, and some of them under one name. */
export type Choice<T extends string> = { value: T; label: Label };
export type ChoiceGroup<T extends string> = { label: Label; options: readonly Choice<T>[] };

/** A message in the page's language, with its Cyrillic twin on the bichig site. */
export function say<I extends object>(
	message: (inputs: I, options?: Options) => string,
	inputs: I = {} as I
): Words {
	const text = message(inputs);
	return isBichig() ? { text, twin: message(inputs, { locale: SPOKEN }) } : text;
}

export const words = (label: Label): Words =>
	typeof label === 'function' ? say(label as (inputs: object, options?: Options) => string) : label;

/** What is shown. */
export const shown = (label: Label): string => {
	const w = words(label);
	return typeof w === 'string' ? w : w.text;
};

/** What a screen reader says, for `aria-label` and the like. */
export const spoken = (label: Label): string => {
	const w = words(label);
	return typeof w === 'string' ? w : w.twin;
};

/** The same words with a capital at their head, as a heading has them. */
export function capital(label: Label): Words {
	const raise = (text: string) => text.charAt(0).toLocaleUpperCase('mn') + text.slice(1);
	const w = words(label);
	return typeof w === 'string' ? raise(w) : { text: w.text, twin: raise(w.twin) };
}

/** A tooltip: across only, since bichig is read in its own columns, not in a tooltip. */
export const tooltip = (label: Label): string | undefined =>
	isBichig() ? undefined : spoken(label);
