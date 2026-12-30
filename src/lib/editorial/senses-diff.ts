// What a change does to a definition, for reading: which of its senses and set phrases are new,
// gone, moved or put differently, and within a text the words that changed.

import { cut } from '../cut.ts';
import type { Phrase, Sense } from '../definitions.ts';

export interface Piece {
	change: 'same' | 'added' | 'removed';
	text: string;
}

const TOKEN = /[\p{L}\p{M}\p{N}]+|\s+|[^\p{L}\p{M}\p{N}\s]/gu;
const isWord = (token: string) => /[\p{L}\p{N}]/u.test(token);

/** For each place in `a` and `b`, how many tokens the rest of the two have in common, in order. */
function commonTable(a: readonly string[], b: readonly string[]): Uint16Array[] {
	const table = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
	for (let i = a.length - 1; i >= 0; i--)
		for (let j = b.length - 1; j >= 0; j--)
			table[i][j] =
				a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
	return table;
}

/** Of the words of two texts, the part they share. */
function likeness(a: string, b: string): number {
	const words = (text: string) => text.toLowerCase().match(TOKEN)?.filter(isWord) ?? [];
	const [x, y] = [words(a), words(b)];
	const left = new Map<string, number>();
	for (const word of x) left.set(word, (left.get(word) ?? 0) + 1);
	let shared = 0;
	for (const word of y) {
		const count = left.get(word) ?? 0;
		if (count > 0) shared++;
		left.set(word, count - 1);
	}
	return x.length + y.length === 0 ? 0 : (2 * shared) / (x.length + y.length);
}

/** Two texts with fewer words in common than this are shown one after the other, whole. */
const ALIKE = 0.4;

/** What was with what is, piece by piece; what went stands before what came in its place. */
export function diffText(before: string, after: string): Piece[] {
	if (before === after) return before === '' ? [] : [{ change: 'same', text: before }];
	const whole = (): Piece[] => [
		...(before === '' ? [] : [{ change: 'removed' as const, text: before }]),
		...(after === '' ? [] : [{ change: 'added' as const, text: after }])
	];
	if (likeness(before, after) < ALIKE) return whole();

	const [a, b] = [before.match(TOKEN) ?? [], after.match(TOKEN) ?? []];
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) start++;
	let end = 0;
	while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
	const [x, y] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];

	const table = commonTable(x, y);
	const pieces: Piece[] = [];
	let [went, came, kept] = ['', '', ''];
	const turn = () => {
		if (went) pieces.push({ change: 'removed', text: went });
		if (came) pieces.push({ change: 'added', text: came });
		[went, came] = ['', ''];
	};
	const keep = (text: string) => {
		if (text) pieces.push({ change: 'same', text });
	};
	keep(a.slice(0, start).join(''));
	for (let i = 0, j = 0; i < x.length || j < y.length;) {
		if (i < x.length && j < y.length && x[i] === y[j]) {
			kept += x[i];
			i++;
			j++;
			continue;
		}
		// A space or a comma alone does not part two changes.
		if (isWord(kept) || (went === '' && came === '')) {
			turn();
			keep(kept);
		} else {
			went += kept;
			came += kept;
		}
		kept = '';
		if (j >= y.length || (i < x.length && table[i + 1][j] >= table[i][j + 1])) went += x[i++];
		else came += y[j++];
	}
	turn();
	keep(kept + a.slice(a.length - end).join(''));
	return pieces;
}

export interface Change<T> {
	change: 'same' | 'changed' | 'added' | 'removed';
	before?: T;
	after?: T;
	/** It stands elsewhere among the others. */
	moved: boolean;
}

/** The longest run of rising numbers in `list`: those of a list that kept their order. */
function rising(list: readonly number[]): Set<number> {
	const best: number[][] = [];
	for (const n of list) {
		const longest = best.filter((run) => run.at(-1)! < n).reduce<number[]>(longer, []);
		best.push([...longest, n]);
	}
	return new Set(best.reduce<number[]>(longer, []));
}
const longer = (a: number[], b: number[]) => (b.length > a.length ? b : a);

/**
 * Which of `after` is which of `before`: first what is the very same, then what `textOf` says is,
 * then the likest. In the order of `after`, what is gone where it stood.
 */
function align<T extends { text: string }>(
	before: readonly T[],
	after: readonly T[],
	like: (a: T, b: T) => number
): Change<T>[] {
	const from = new Map<number, number>();
	const free = new Set(before.keys());
	const pair = (is: (a: T, b: T) => boolean) => {
		for (const [j, b] of after.entries()) {
			if (from.has(j)) continue;
			const i = [...free].find((i) => is(before[i], b));
			if (i === undefined) continue;
			from.set(j, i);
			free.delete(i);
		}
	};
	const isSame = (a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
	pair(isSame);
	pair((a, b) => a.text !== '' && a.text === b.text);
	const scores = after
		.flatMap((b, j) =>
			from.has(j) ? [] : [...free].map((i) => ({ i, j, score: like(before[i], b) }))
		)
		.filter(({ score }) => score >= ALIKE)
		.sort((a, b) => b.score - a.score);
	for (const { i, j } of scores) {
		if (from.has(j) || !free.has(i)) continue;
		from.set(j, i);
		free.delete(i);
	}

	const order = [...after.keys()].flatMap((j) => from.get(j) ?? []);
	const inPlace = rising(order);
	const gone = (i: number): Change<T> => ({ change: 'removed', before: before[i], moved: false });
	const out: Change<T>[] = [];
	const left = [...free].sort((a, b) => a - b);
	for (const [j, b] of after.entries()) {
		const i = from.get(j);
		if (i === undefined) {
			out.push({ change: 'added', after: b, moved: false });
			continue;
		}
		if (inPlace.has(i)) while (left.length > 0 && left[0] < i) out.push(gone(left.shift()!));
		const change = isSame(before[i], b) ? 'same' : 'changed';
		out.push({ change, before: before[i], after: b, moved: !inPlace.has(i) });
	}
	return [...out, ...left.map(gone)];
}

const phrasesOf = ({ phrases = [] }: Sense) => phrases.map(({ text }) => text);

/** The senses of two versions, each beside what it was. */
export const diffSenses = (before: readonly Sense[], after: readonly Sense[]): Change<Sense>[] =>
	align(before, after, (a, b) => {
		const [x, y] = [phrasesOf(a), phrasesOf(b)];
		const shared = x.filter((text) => y.includes(text)).length;
		const phrases = shared === 0 ? 0 : (2 * shared) / (x.length + y.length);
		return Math.max(likeness(a.text, b.text), phrases);
	});

/** The set phrases of a sense, each beside what it was. */
export const diffPhrases = (before?: Sense, after?: Sense): Change<Phrase>[] =>
	align(before?.phrases ?? [], after?.phrases ?? [], (a, b) =>
		Math.max(
			likeness(a.text, b.text),
			a.meaning && a.meaning === b.meaning ? 1 : likeness(a.meaning ?? '', b.meaning ?? '')
		)
	);

/** How much of what did not change stays beside what did, and the most that is shown of a text. */
const [AROUND, MOST] = [32, 180];

const cutEnd = (text: string) => cut(text, AROUND);
const cutStart = (text: string) =>
	text.length <= AROUND ? text : `…${text.slice(text.indexOf(' ', text.length - AROUND))}`;

/** A long text's pieces for a list: what changed, with a few words of the rest around it. */
export function brief(pieces: readonly Piece[]): Piece[] {
	if (pieces.reduce((sum, { text }) => sum + text.length, 0) <= MOST) return [...pieces];
	const last = pieces.length - 1;
	return pieces.map(({ change, text }, i) => {
		if (change !== 'same' || last === 0) return { change, text: cut(text, MOST) };
		if (i === 0) return { change, text: cutStart(text) };
		if (i === last) return { change, text: cutEnd(text) };
		const short = text.length <= 2 * AROUND;
		return { change, text: short ? text : `${cutEnd(text)} ${cutStart(text)}` };
	});
}
