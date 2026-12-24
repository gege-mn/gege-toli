// The definitions, a set of their own under their own licence: `definitions/` at the top of the
// repository, never part of `data/` or its downloads.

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

/** What is wrong in `definitions/definitions.jsonl`, given the numbers of the live entries. */
export function checkDefinitions(text: string, live: ReadonlySet<number>): string[] {
	const problems: string[] = [];
	const at = (n: number, msg: string) => problems.push(`definitions.jsonl:${n}: ${msg}`);
	if (!text.endsWith('\n') || text.endsWith('\n\n') || text.includes('\r'))
		problems.push('definitions.jsonl: must be lines, each ended by one newline');
	const ascending = (ids: readonly number[]) => ids.every((id, i) => i === 0 || ids[i - 1] < id);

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
			const whole = hasShape(value, {
				n: { needed: true, is: (number) => number === n },
				cyrillic: {
					needed: true,
					is: (forms) => isList(forms, (form) => isText(form) && FORM.test(form))
				},
				homonym: { is: (number) => Number.isInteger(number) && Number(number) > 0 },
				words: { needed: true, is: (ids) => Array.isArray(ids) && ids.every(Number.isInteger) },
				senses: { needed: true, is: (senses) => isList(senses, isSense) }
			});
			if (!whole) return at(n, 'not a definition, or not in canonical form');
			if (JSON.stringify(value) !== line) at(n, 'not in canonical form');
			const { words } = value as Definition;
			if (!ascending(words)) at(n, 'words must be ascending, each once');
			for (const id of words) if (!live.has(id)) at(n, `defines ${id}, which is no live entry`);
		});
	return problems;
}
