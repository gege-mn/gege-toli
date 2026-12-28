// What a word means, made ready for its page from the definitions of its entry: the words they
// tell apart, the senses of each, and the set phrases that stand under those.

import { cut } from '#lib/cut.ts';
import type { Definition, Phrase, Sense } from '#lib/definitions.ts';
import { classify, foldBichig, foldCyrillic } from '#lib/search/fold.ts';

/** One of the words that share an entry (хар, хар², хар³), or the only one. */
export interface Group {
	/** The form it is defined under. */
	form: string;
	/** Its number among those written alike. */
	homonym?: number;
	senses: Sense[];
}

/** Whether two set phrases are one: written alike, and neither says something else than the other. */
const isOne = (a: Phrase, b: Phrase) =>
	a.text === b.text &&
	(a.meaning === b.meaning || a.meaning === undefined || b.meaning === undefined);

const union = (a: readonly string[] = [], b: readonly string[] = []) => [...new Set([...a, ...b])];

/**
 * What an entry means, from all its definitions. Words the dictionary defines apart may share an
 * entry, and it gives some of them one sense: that sense stands once, under the first of them,
 * with the examples and phrases of all. So does a phrase that stands under several senses.
 */
export function groupsOf(definitions: readonly Definition[]): Group[] {
	const groups = new Map<string, Group>();
	const senses = new Map<string, Sense>();
	const phrases: Phrase[] = [];

	/** Puts a phrase under a sense, unless it stands in the entry already. */
	function stand(phrase: Phrase, sense: Sense) {
		const same = phrases.find((other) => isOne(other, phrase));
		if (!same) {
			const own = { ...phrase };
			phrases.push(own);
			(sense.phrases ??= []).push(own);
			return;
		}
		if (phrase.meaning !== undefined) same.meaning = phrase.meaning;
		const examples = union(same.examples, phrase.examples);
		if (examples.length > 0) same.examples = examples;
	}

	for (const { cyrillic, homonym, senses: given } of definitions) {
		const [form] = cyrillic;
		const name = `${form} ${homonym ?? ''}`;
		const group: Group = groups.get(name) ?? { form, ...(homonym && { homonym }), senses: [] };
		groups.set(name, group);
		for (const { text, tags, examples, phrases: under = [] } of given) {
			const key = text && JSON.stringify([text, tags]);
			let sense = key ? senses.get(key) : undefined;
			if (!sense) {
				sense = { text, ...(tags && { tags }), ...(examples && { examples }) };
				group.senses.push(sense);
				if (key) senses.set(key, sense);
			} else if (examples) sense.examples = union(sense.examples, examples);
			for (const phrase of under) stand(phrase, sense);
		}
	}
	return [...groups.values()]
		.map((group) => ({
			...group,
			senses: group.senses.filter(({ text, phrases: under }) => text !== '' || under)
		}))
		.filter((group) => group.senses.length > 0);
}

/** A sense that says something, as it stands among the others. */
export interface Meaning {
	sense: Sense;
	/** Its number among all those of the entry, by which its phrases are told. */
	of: number;
	/** Its number among those of its own word; none where that has no other. */
	n?: number;
	/** The word it is the first sense of, where the entry has several words. */
	word?: { form: string; homonym?: number };
}

/**
 * The senses that say something, word by word. A word is named by its form, with its number where
 * another here has the same form; the first is not, where it is the headword itself.
 */
export function meaningsOf(groups: readonly Group[], headword?: string): Meaning[] {
	const said = groups
		.map((group) => ({ ...group, senses: group.senses.filter(({ text }) => text !== '') }))
		.filter(({ senses }) => senses.length > 0);
	let of = 0;
	return said.flatMap(({ form, homonym, senses }, g) => {
		const numbered = said.some((other, i) => i !== g && other.form === form) ? homonym : undefined;
		const known = g === 0 && numbered === undefined && form === headword?.toLowerCase();
		const word = said.length > 1 && !known && { form, ...(numbered && { homonym: numbered }) };
		return senses.map((sense, i) => ({
			sense,
			of: ++of,
			...(senses.length > 1 && { n: i + 1 }),
			...(i === 0 && word && { word })
		}));
	});
}

/** A set phrase, with the number of the sense it stands under; none under one that says nothing. */
export interface ListedPhrase extends Phrase {
	of: number | null;
}

/** Every set phrase of an entry in one list, in the order of the senses. */
export function phrasesOf(groups: readonly Group[]): ListedPhrase[] {
	let said = 0;
	return groups
		.flatMap(({ senses }) => senses)
		.flatMap(({ text, phrases = [] }) => {
			const of = text === '' ? null : ++said;
			return phrases.map((phrase) => ({ ...phrase, of }));
		});
}

/** More set phrases than these stand under a tab of their own. */
const FEW = 6;

/** Whether there is so much to say of a word that its page has tabs. */
export const isTabbed = (groups: readonly Group[]): boolean =>
	meaningsOf(groups).length > 0 && phrasesOf(groups).length > FEW;

/** A sense in a word or two: the first thing it says, without what stands in brackets. */
export function nameOf(text: string, max = 24): string {
	const clauses = text.replace(/\([^)]*\)/gu, ' ').split(/[,;:.]/u);
	return cut((clauses.find((clause) => /\p{L}/u.test(clause)) ?? text).trim(), max);
}

/** The entries that phrases have of their own, by the phrase. */
export type PhraseEntries = Readonly<Record<string, { id: number; bichig: string }>>;

/** What the list of phrases is narrowed to when not to a sense, by its number: the phrases under none… */
export const OTHER = 'other';
/** …and those with an entry of their own. */
export const OWN = 'own';

/** One way to narrow the list of phrases, and how many it leaves. */
export interface Way {
	value: string;
	count: number;
}

/** The ways to narrow a list of phrases. One that would leave them all is none. */
export function waysToNarrow(phrases: readonly ListedPhrase[], entries: PhraseEntries): Way[] {
	const counts = new Map<number | null, number>();
	for (const { of } of phrases) counts.set(of, (counts.get(of) ?? 0) + 1);
	const none = counts.get(null) ?? 0;
	counts.delete(null);
	return [
		...[...counts].map(([of, count]) => ({ value: String(of), count })),
		{ value: OTHER, count: none },
		{ value: OWN, count: phrases.filter(({ text }) => entries[text]).length }
	].filter(({ count }) => count > 0 && count < phrases.length);
}

/** What is left of a list of phrases, narrowed one of those ways and searched for what is typed. */
export function narrow(
	phrases: readonly ListedPhrase[],
	entries: PhraseEntries,
	{ way, typed = '' }: { way?: string | null; typed?: string }
): ListedPhrase[] {
	const text = typed.trim().toLowerCase();
	const script = classify(text);
	const spelled = foldCyrillic(text);
	const drawn = foldBichig(text);
	const kept = (phrase: ListedPhrase) =>
		!way || (way === OWN ? !!entries[phrase.text] : String(phrase.of ?? OTHER) === way);
	const found = (phrase: ListedPhrase) =>
		text === '' ||
		(script === 'cyrillic' && foldCyrillic(phrase.text).includes(spelled)) ||
		(script === 'bichig' && foldBichig(entries[phrase.text]?.bichig ?? '').includes(drawn)) ||
		!!phrase.meaning?.toLowerCase().includes(text);
	return phrases.filter((phrase) => kept(phrase) && found(phrase));
}

const LETTERS = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

/** The meanings of a phrase that has several, `а. …; б. …`; one that has one is given whole. */
export function lettered(meaning: string): string[] {
	const parts = meaning.split(/(?:^|[;.]?\s+)([а-яёөү])\. (?=\S)/u);
	// Its letters go on in order from а, or it is a text with a letter and a stop somewhere in it.
	const letters = parts.filter((_, i) => i % 2 === 1).map((letter) => LETTERS.indexOf(letter));
	const inOrder = letters.every((at, i) => (i === 0 ? at === 0 : at > letters[i - 1]));
	return parts[0] === '' && letters.length > 1 && inOrder
		? parts.filter((_, i) => i > 0 && i % 2 === 0)
		: [meaning];
}
