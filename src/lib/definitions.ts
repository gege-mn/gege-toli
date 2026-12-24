// The definitions, a set of their own under their own licence: `definitions/` at the top of the
// repository, never part of `data/` or its downloads.

import { foldRoman } from './search/fold.ts';
import { setOf } from './sets.ts';
import { escapeInvisibles, type Word } from './words.ts';

export interface Phrase {
	/** The set phrase the word stands in. */
	text: string;
	meaning?: string;
	examples?: string[];
}

export interface Sense {
	/** What the word means, plain text in Cyrillic; empty when the sense is only its phrases. */
	text: string;
	/** What kind of word or use it is: ургамал, хуучирсан, шилжсэн. */
	tags?: string[];
	examples?: string[];
	phrases?: Phrase[];
}

/** One line of `definitions/definitions.jsonl`: a headword as the dictionary defines it. */
export interface Definition {
	/** Its number in the set, from 1. */
	n: number;
	/** The headword and its other forms, lower case, without the homonym's numeral. */
	cyrillic: string[];
	/** Which of several words written alike it is: 1, 2, 3. */
	homonym?: number;
	/** The entries of `data/` it defines, ascending; none when the dictionary has no such word. */
	words: number[];
	senses: Sense[];
}

const FORM = /^[\p{Ll}\p{M}\d]+(?:[ ,.()/’-]+[\p{Ll}\p{M}\d]+)*[).]?$/u;
const isText = (value: unknown): value is string =>
	typeof value === 'string' && value !== '' && value === value.trim();
const isList = (value: unknown, item: (one: unknown) => boolean) =>
	Array.isArray(value) && value.length > 0 && value.every(item);
const isTexts = (value: unknown) => isList(value, isText);

/** Whether an object has these fields and no others, in this order, those with a test passing it. */
function hasShape(
	value: unknown,
	fields: Readonly<Record<string, { needed?: boolean; is: (field: unknown) => boolean }>>
): boolean {
	if (typeof value !== 'object' || value === null) return false;
	const given = value as Record<string, unknown>;
	const order = Object.keys(fields).filter((name) => name in given);
	return (
		Object.keys(given).join() === order.join() &&
		Object.entries(fields).every(([name, { needed, is }]) =>
			name in given ? is(given[name]) : !needed
		)
	);
}

const isPhrase = (value: unknown) =>
	hasShape(value, {
		text: { needed: true, is: isText },
		meaning: { is: isText },
		examples: { is: isTexts }
	});

const isSense = (value: unknown) =>
	hasShape(value, {
		text: { needed: true, is: (text) => text === '' || isText(text) },
		tags: { is: isTexts },
		examples: { is: isTexts },
		phrases: { is: (phrases) => isList(phrases, isPhrase) }
	}) &&
	((value as Sense).text !== '' || (value as Sense).phrases !== undefined);

const isNumber = (value: unknown) => Number.isInteger(value) && Number(value) > 0;

const isDefinition = (value: unknown): value is Definition =>
	hasShape(value, {
		n: { needed: true, is: isNumber },
		cyrillic: {
			needed: true,
			is: (forms) => isList(forms, (form) => isText(form) && FORM.test(form))
		},
		homonym: { is: isNumber },
		words: { needed: true, is: (ids) => Array.isArray(ids) && ids.every(isNumber) },
		senses: { needed: true, is: (senses) => isList(senses, isSense) }
	});

/** One line of `definitions/definitions.jsonl`, exactly as it must be written. */
export const formatDefinition = (definition: Definition) =>
	escapeInvisibles(JSON.stringify(definition));

/** Problems in one parsed definition, judged on its own. */
export function definitionProblems(value: unknown): string[] {
	if (!isDefinition(value)) return ['not a definition, or not in canonical form'];
	const { words } = value;
	return words.every((id, i) => i === 0 || words[i - 1] < id)
		? []
		: ['words must be ascending, each once'];
}

/** What is wrong in `definitions/definitions.jsonl`, given the numbers of the live entries. */
export function checkDefinitions(text: string, live: ReadonlySet<number>): string[] {
	const problems: string[] = [];
	const at = (n: number, msg: string) => problems.push(`definitions.jsonl:${n}: ${msg}`);
	if (!text.endsWith('\n') || text.endsWith('\n\n') || text.includes('\r'))
		problems.push('definitions.jsonl: must be lines, each ended by one newline');

	text
		.replace(/\n$/, '')
		.split('\n')
		.forEach((line, i) => {
			const n = i + 1;
			let value: unknown;
			try {
				value = JSON.parse(line);
			} catch {
				return at(n, 'not JSON');
			}
			for (const problem of definitionProblems(value)) at(n, problem);
			if (!isDefinition(value)) return;
			if (value.n !== n) at(n, `is numbered ${value.n}`);
			if (formatDefinition(value) !== line) at(n, 'not in canonical form');
			for (const id of value.words)
				if (!live.has(id)) at(n, `defines ${id}, which is no live entry`);
		});
	return problems;
}

/** What tells words written alike apart: `definitions/letters.json`, by a definition's number. */
export interface Letters {
	/**
	 * The letters of the word it defines, as `lettersOf` gives them, a space between two spellings;
	 * null where it is not known which of the words it is of.
	 */
	letters: Record<string, string | null>;
	/** The place it defines, as the place's entry writes it: Тайвань. */
	names: Record<string, string>;
}

// Letters that share a shape, or that the dictionary's old script writes now one way, now another.
const ALIKE: [RegExp, string][] = [
	[/e/g, 'a'],
	[/o/g, 'u'],
	[/d/g, 't'],
	[/y/g, 'i'],
	[/kh|g/g, 'k'],
	[/i+/g, 'i'],
	[/k+/g, 'k'],
	[/^i(?=[au])/, '']
];

/** A romanized word's letters, those that are alike made one. */
export const lettersOf = (roman: string) =>
	ALIKE.reduce((letters, [from, to]) => letters.replace(from, to), foldRoman(roman));

/**
 * Finds the entries a definition is of: the live words written as its headword, or else as its
 * other forms. Of words written alike it is of those with its letters, or of all where it has none
 * or none fits. One that `letters` leaves out stays with the oldest of them, so that a word added
 * later beside it takes nothing.
 */
export function linker(words: Iterable<Word>, { letters, names }: Letters) {
	const live = [...words].filter((w) => w.status !== 'rejected').sort((a, b) => a.id - b.id);
	const byForm = (list: readonly Word[]) => {
		const found = new Map<string, Word[]>();
		for (const word of list)
			for (const form of word.cyrillic) found.set(form, [...(found.get(form) ?? []), word]);
		return (form: string) => found.get(form) ?? [];
	};
	const ordinary = byForm(live.filter((w) => w.names === undefined));
	const places = byForm(live.filter((w) => setOf(w) === 'places'));
	const lead = (word: Word) => word.variantOf ?? word.id;

	return ({ n, cyrillic: [form, ...others] }: Pick<Definition, 'n' | 'cyrillic'>): number[] => {
		const headed = ordinary(form);
		const alike = headed.length > 0 ? headed : others.flatMap(ordinary);
		const own =
			n in letters
				? (letters[n]?.split(' ') ?? [])
				: alike.slice(0, 1).map((w) => lettersOf(w.roman));
		const fit = alike.filter((w) => own.includes(lettersOf(w.roman)));
		// Another right spelling of a word means what the leading one does.
		const leads = new Set((fit.length > 0 ? fit : alike).map(lead));
		const found = alike.filter((w) => leads.has(lead(w)));
		const place = n in names ? places(names[n]) : [];
		return [...new Set([...found, ...place].map((w) => w.id))].sort((a, b) => a - b);
	};
}
