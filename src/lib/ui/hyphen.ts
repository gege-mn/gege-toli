/** How many letters the longest part of a text has, which a line must have room for. */
export const longestPart = (text: string) =>
	Math.max(...text.split(/[\s-]+/u).map((part) => part.length));

const SHY = '\u00AD';
const VOWEL = 'аэиоуөүеёюяы';
const LETTER = /[а-яёөү]/i;

const isVowel = (c: string | undefined) => c !== undefined && VOWEL.includes(c.toLowerCase());
const isConsonant = (c: string | undefined) =>
	c !== undefined && LETTER.test(c) && !isVowel(c) && !'ьъй'.includes(c.toLowerCase());

/**
 * Cyrillic text with a soft hyphen at each end of a syllable, for a place too narrow for a whole
 * word: a syllable begins with the consonant before a vowel. Browsers have no Mongolian of their
 * own. A part of a word with a hyphen of its own, Бат-Эрдэнэ, is left to break there.
 */
export const hyphenated = (text: string) =>
	text.replace(/[а-яёөү]{6,}/giu, (word, at: number) => {
		const joined = text[at - 1] === '-' || text[at + word.length] === '-';
		if (joined && word.length <= 8) return word;
		let out = '';
		for (let i = 0; i < word.length; i++) {
			if (i >= 2 && i <= word.length - 2 && isConsonant(word[i]) && isVowel(word[i + 1]))
				out += SHY;
			out += word[i];
		}
		return out;
	});
