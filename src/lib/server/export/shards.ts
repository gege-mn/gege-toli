import { canonicalWord, formatWord, shardOf, type Word } from '../../words.ts';

/** File order: by bichig (UTF-16 code units), then by id. */
export const compareWords = (a: Pick<Word, 'bichig' | 'id'>, b: Pick<Word, 'bichig' | 'id'>) =>
	a.bichig < b.bichig ? -1 : a.bichig > b.bichig ? 1 : a.id - b.id;

/** Words in file order. */
export const sortWords = (words: Iterable<Word>) => [...words].sort(compareWords);

/** One line of a word file. */
export const wordLine = (word: Word) => formatWord(canonicalWord(word)) + '\n';

/** Words → `<letter>.jsonl` → contents, exactly as `data/words` keeps them. */
export function renderShards(words: Iterable<Word>): Map<string, string> {
	const lines = new Map<string, string[]>();
	for (const word of sortWords(words)) {
		const name = shardOf(word.bichig);
		const list = lines.get(name) ?? [];
		if (list.length === 0) lines.set(name, list);
		list.push(wordLine(word));
	}
	return new Map(
		[...lines].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, list]) => [name, list.join('')])
	);
}

/** All words as one JSONL text, for the monthly snapshot. */
export const renderWordsJsonl = (words: Iterable<Word>) => sortWords(words).map(wordLine).join('');
