// What the forms of an entry have to choose from, in the language of the page: made anew for
// each, for one server answers in all of them.

import { groupLabel, kindLabel, nameLabel } from '#lib/ui/format.ts';
import type { Choice, ChoiceGroup } from '#lib/ui/words.ts';
import { GROUPS, isWordly, NAME_GROUPS, NAMES, type Names } from '#lib/names.ts';
import { KINDS, type Kind } from '#lib/words.ts';

const named = (names: readonly Names[]): Choice<Names>[] =>
	names.map((name) => ({ value: name, label: nameLabel(name) }));

/** The kinds of entry other than a name. */
export const wordKinds = (): Choice<Kind>[] =>
	KINDS.filter((k) => k !== 'name').map((k) => ({ value: k, label: kindLabel(k) }));

/** What a proper name may name, by group. */
export const namedThings = (): ChoiceGroup<Names>[] =>
	GROUPS.map((group) => ({
		label: groupLabel(group),
		options: named(NAME_GROUPS[group].filter((n) => !isWordly(n)))
	})).filter(({ options }) => options.length > 0);

/** What an ordinary word may name: a people, a language. */
export const wordlyThings = (): Choice<Names>[] => named(NAMES.filter(isWordly));
