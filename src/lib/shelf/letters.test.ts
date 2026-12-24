import { expect, test } from 'vitest';
import { lettered } from './letters.ts';

test('a list opens at the first word of each letter, capital or not', () => {
	const { words, letters } = lettered(
		['аймгийн Засаг дарга', 'Аж ахуй', 'Байгаль', 'Үндэсний'].map((caption) => ({ caption }))
	);
	expect(words.map((w) => w.anchor)).toEqual(['А', undefined, 'Б', 'Ү']);
	expect(letters.map((l) => l.letter)).toEqual(['А', 'Б', 'Ү']);
	expect(letters[2].href).toBe('#Ү');
	expect(lettered([])).toEqual({ words: [], letters: [] });
});
