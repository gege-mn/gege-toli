import type { Word } from '../words.ts';

// A stand-in until the search branch lands its folding; the signatures are the contract.

export function searchKeys(word: Word): { key: string; rank: number }[] {
	const [head, ...rest] = word.cyrillic;
	return [
		{ key: head, rank: 0 },
		...rest.map((key) => ({ key, rank: 1 })),
		{ key: word.bichig, rank: 2 },
		{ key: word.roman, rank: 3 },
		...(word.misspellings ?? []).map((m) => ({ key: m.bichig, rank: 4 }))
	];
}

export function searchText(word: Word): string {
	return [...word.cyrillic, word.roman, word.bichig].join(' ');
}
