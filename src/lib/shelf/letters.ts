/**
 * A list in the order of the alphabet, the first word of each letter marked as the place its
 * letter opens the list at, and those letters (`Index`).
 */
export function lettered<Word extends { caption: string }>(list: readonly Word[]) {
	const letters: { letter: string; href: string }[] = [];
	const words = list.map((word): Word & { anchor?: string } => {
		const letter = word.caption[0].toUpperCase();
		if (letters.some((l) => l.letter === letter)) return word;
		letters.push({ letter, href: `#${letter}` });
		return { ...word, anchor: letter };
	});
	return { words, letters };
}
