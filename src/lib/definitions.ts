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
	/**
	 * The headword and its other forms, without the homonym's numeral: lower case in the set, and in
	 * one written here as its entry has them.
	 */
	cyrillic: string[];
	/** Which of several words written alike it is: 1, 2, 3. */
	homonym?: number;
	/** The entries of `data/` it defines, ascending; none when the dictionary has no such word. */
	words: number[];
	senses: Sense[];
}

/** How many definitions toli.query.mn's set has: those with a number up to this are its own. */
export const SET_SIZE = 30_901;
/** The number of the first definition written here. */
export const FIRST_OWN = 100_001;

export type Licence = 'CC-BY-NC-SA-3.0' | 'CC-BY-4.0';

/** One of toli.query.mn's stays under its licence whatever is changed in it. */
export const licenceOf = (n: number): Licence => (n < FIRST_OWN ? 'CC-BY-NC-SA-3.0' : 'CC-BY-4.0');

/** What a version of a definition says; without senses, that it was taken out. */
export type DefinitionDoc = Pick<Definition, 'words' | 'cyrillic' | 'homonym' | 'senses'>;

/** A version made on the site. */
export interface DefinitionVersion extends DefinitionDoc {
	n: number;
	version: number;
	/** The contributors whose words it has, in the order they first wrote. */
	writers: number[];
}

/** One line of `definitions/changes.jsonl`. */
export interface DefinitionChange extends DefinitionVersion {
	/** The event that made it. */
	event: number;
	licence: Licence;
}

/** A definition as a page is given it: with its version, and who of the contributors wrote in it. */
export interface CreditedDefinition extends Definition {
	version: number;
	writers: number[];
}

/** What a suggestion asks: a change to definition `n`, or a new one; without senses, to take it out. */
export interface DefinitionProposal {
	n?: number;
	senses: Sense[];
}

/** About as much again as the longest of the set. */
export const DEFINITION_LIMITS = {
	senses: 40,
	text: 4000,
	tags: 5,
	examples: 30,
	example: 500,
	phrases: 200,
	phrase: 200,
	meaning: 1000,
	/** All of the senses together, as JSON. */
	whole: 20_000
} as const;

/** The kinds of words and uses the set tells apart, the commonest first. */
export const TAGS = [
	'шилжсэн',
	'ургамал',
	'амьтан',
	'хуучирсан',
	'яриа',
	'шашин',
	'зурхай',
	'бичиг',
	'зүйрлэсэн',
	'шоодсон',
	'нэр үг',
	'цээрлэсэн',
	'манж үг',
	'хүндэтгэл',
	'санскрит үг',
	'уран зохиол',
	'хэл зүй',
	'оньсого',
	'оноосон нэр'
] as const;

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

const lengthOf = (text: string) => [...text].length;
const LINE_BREAK = /[\n\r\u2028\u2029]/u;
const MONGOLIAN = /[\u1800-\u18AF\u{11660}-\u{1167F}]/u;
const UNSEEN = /\p{C}|[^\S ]/u;

/** What is wrong in senses that may come from anybody: over a limit, or not as they must be. */
export function judgeSenses(senses: unknown): { over: string[]; wrong: string[] } {
	const over: string[] = [];
	const wrong: string[] = [];
	const L = DEFINITION_LIMITS;

	const text = (value: unknown, what: string, max: number) => {
		if (typeof value !== 'string') wrong.push(`${what} is not text`);
		else if (lengthOf(value) > max) over.push(`${what} is over ${max} characters`);
		else if (LINE_BREAK.test(value)) wrong.push(`${what} has a line break`);
		else if (value.trim() === '') wrong.push(`${what} is empty`);
		else if (value !== value.trim()) wrong.push(`${what} has a space at an end`);
		else if (MONGOLIAN.test(value)) wrong.push(`${what} has Mongolian script`);
		else if (UNSEEN.test(value)) wrong.push(`${what} has a character that does not show`);
	};
	const list = (
		value: unknown,
		what: string,
		max: number,
		each: (one: unknown, what: string) => void
	) => {
		if (value === undefined) return;
		if (!Array.isArray(value)) wrong.push(`${what}s are not a list`);
		else if (value.length === 0) wrong.push(`${what}s are an empty list`);
		else if (value.length > max) over.push(`over ${max} ${what}s`);
		else value.forEach((one, i) => each(one, `${what} ${i + 1}`));
	};
	const fieldsOf = (value: unknown, what: string, known: readonly string[]) => {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) {
			wrong.push(`${what} is not an object`);
			return null;
		}
		for (const key of Object.keys(value))
			if (!known.includes(key)) wrong.push(`${what} does not have ${key}`);
		return value as Record<string, unknown>;
	};
	const examples = (value: unknown, what: string) =>
		list(value, `${what} example`, L.examples, (one, which) => text(one, which, L.example));

	const phrase = (value: unknown, what: string) => {
		const p = fieldsOf(value, what, ['text', 'meaning', 'examples']);
		if (!p) return;
		text(p.text, `${what} text`, L.phrase);
		if (p.meaning !== undefined) text(p.meaning, `${what} meaning`, L.meaning);
		examples(p.examples, what);
	};
	const sense = (value: unknown, what: string) => {
		const s = fieldsOf(value, what, ['text', 'tags', 'examples', 'phrases']);
		if (!s) return;
		if (s.text !== '') text(s.text, `${what} text`, L.text);
		else if (s.phrases === undefined) wrong.push(`${what} says nothing`);
		list(s.tags, `${what} tag`, L.tags, (tag, which) => {
			if (!(TAGS as readonly unknown[]).includes(tag))
				wrong.push(`${which} is not one of the tags`);
		});
		if (Array.isArray(s.tags) && new Set(s.tags).size < s.tags.length)
			wrong.push(`${what} has a tag twice`);
		examples(s.examples, what);
		list(s.phrases, `${what} phrase`, L.phrases, phrase);
	};

	if (Array.isArray(senses) && senses.length === 0) return { over, wrong };
	list(senses ?? null, 'sense', L.senses, sense);
	if (over.length + wrong.length === 0 && lengthOf(JSON.stringify(senses)) > L.whole)
		over.push(`the senses are over ${L.whole} characters together`);
	return { over, wrong };
}

/** The same in one list. No senses at all are right: those of a definition taken out. */
export const sensesProblems = (senses: unknown): string[] => {
	const { over, wrong } = judgeSenses(senses);
	return [...over, ...wrong];
};

/** Senses without problems as they are kept: their fields in order, each letter one character. */
export const canonicalSenses = (senses: readonly Sense[]): Sense[] => {
	const nfc = (text: string) => text.normalize('NFC');
	return senses.map(({ text, tags, examples, phrases }) => ({
		text: nfc(text),
		...(tags && { tags: [...tags] }),
		...(examples && { examples: examples.map(nfc) }),
		...(phrases && {
			phrases: phrases.map((p) => ({
				text: nfc(p.text),
				...(p.meaning !== undefined && { meaning: nfc(p.meaning) }),
				...(p.examples && { examples: p.examples.map(nfc) })
			}))
		})
	}));
};

const isNumber = (value: unknown) => Number.isInteger(value) && Number(value) > 0;
const isNumbers = (value: unknown) => Array.isArray(value) && value.every(isNumber);
const isAscending = (ids: readonly number[]) => ids.every((id, i) => i === 0 || ids[i - 1] < id);

const isDefinition = (value: unknown): value is Definition =>
	hasShape(value, {
		n: { needed: true, is: isNumber },
		cyrillic: {
			needed: true,
			is: (forms) => isList(forms, (form) => isText(form) && FORM.test(form))
		},
		homonym: { is: isNumber },
		words: { needed: true, is: isNumbers },
		senses: { needed: true, is: (senses) => isList(senses, isSense) }
	});

const isChange = (value: unknown): value is DefinitionChange =>
	hasShape(value, {
		event: { needed: true, is: isNumber },
		n: { needed: true, is: isNumber },
		version: { needed: true, is: isNumber },
		writers: { needed: true, is: isNumbers },
		licence: { needed: true, is: isText },
		words: { needed: true, is: isNumbers },
		// Not FORM: one written here has its entry's own spelling, a name's capital letter with it.
		cyrillic: { needed: true, is: isTexts },
		homonym: { is: isNumber },
		senses: { needed: true, is: (senses) => Array.isArray(senses) && senses.every(isSense) }
	});

/** One line of `definitions/definitions.jsonl`, exactly as it must be written. */
export const formatDefinition = (definition: Definition) =>
	escapeInvisibles(JSON.stringify(definition));

/** The text a `definition.*` event's `sha256` is of. */
export const versionText = (v: DefinitionVersion) =>
	JSON.stringify({
		n: v.n,
		version: v.version,
		writers: v.writers,
		words: v.words,
		cyrillic: v.cyrillic,
		homonym: v.homonym,
		senses: v.senses
	});

/** One line of `definitions/changes.jsonl`, exactly as it must be written. */
export const formatChange = (event: number, v: DefinitionVersion) =>
	escapeInvisibles(
		JSON.stringify({
			event,
			n: v.n,
			version: v.version,
			writers: v.writers,
			licence: licenceOf(v.n),
			words: v.words,
			cyrillic: v.cyrillic,
			homonym: v.homonym,
			senses: v.senses
		})
	);

/** Problems in one parsed definition, judged on its own. */
export function definitionProblems(value: unknown): string[] {
	if (!isDefinition(value)) return ['not a definition, or not in canonical form'];
	return isAscending(value.words) ? [] : ['words must be ascending, each once'];
}

/** Whether a definition can have this number: one of the set, or one written here. */
export const isDefinitionNumber = (n: unknown) =>
	isNumber(n) && (Number(n) <= SET_SIZE || Number(n) >= FIRST_OWN);

/** Problems in one parsed line of `definitions/changes.jsonl`, judged on its own. */
export function changeProblems(value: unknown): string[] {
	if (!isChange(value)) return ['not a version of a definition, or not in canonical form'];
	const { n, writers, words } = value;
	const out: string[] = [];
	if (!isDefinitionNumber(n)) out.push(`${n} is no number of the set, nor of one written here`);
	if (value.licence !== licenceOf(n)) out.push(`is under ${licenceOf(n)}, not ${value.licence}`);
	if (new Set(writers).size !== writers.length) out.push('writers must be each once');
	if (!isAscending(words)) out.push('words must be ascending, each once');
	if (n >= FIRST_OWN && words.length === 0) out.push('is of no entry');
	if (n >= FIRST_OWN && writers.length === 0) out.push('names no writer');
	return out;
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
	const ordinary = byForm(live.filter((w) => setOf(w) === 'words'));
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
