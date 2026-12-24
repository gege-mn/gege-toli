import { KB_ROWS, type KeyLayout } from '@gege-mn/typepad';
import { romanize } from './roman';

/** A letter on the drawn keyboard. */
export interface Key {
	text: string;
	/** Its Latin letter, or both where one letter is written two ways. */
	roman: string;
	/** What types it on a real keyboard, where it is not drawn in its place: `⇧N`. */
	chord?: string;
}

export interface Keyboard {
	/** The three rows of letters, each where a real keyboard has it. */
	rows: Key[][];
	/** The letters of native words the layout has nowhere in those rows. */
	native: Key[];
	/** Likewise those of names and loanwords. */
	foreign: Key[];
}

const NATIVE = [
	...'\u1820\u1821\u1822\u1823\u1824\u1825\u1826\u1828\u1829\u182A\u182C\u182D',
	...'\u182E\u182F\u1830\u1831\u1832\u1833\u1834\u1835\u1836\u1837\u1838'
];
const FOREIGN = [...'\u1827\u182B\u1839\u183B\u183A\u183C\u183D\u183E\u183F\u1840'];

/** One letter for back and front words, which the romanization tells apart. */
const BOTH: Record<string, string> = { '\u182C': 'q k', '\u182D': 'γ g' };

const PLACES = KB_ROWS.map((row) =>
	row.caps.map((cap) => cap.code).filter((code) => code.startsWith('Key'))
).filter((row) => row.length > 0);

const keyOf = (text: string): Key => ({ text, roman: BOTH[text] ?? romanize(text) ?? '' });

/** A layout's keys, as they are drawn for whoever has no such keyboard. */
export function keyboardOf(layout: KeyLayout): Keyboard {
	const rows = PLACES.map((codes) => codes.map((code) => keyOf(layout.base[code])));
	const drawn = new Set(rows.flat().map((key) => key.text));
	const rest = (letters: string[]) =>
		letters
			.filter((letter) => !drawn.has(letter))
			.map((letter): Key => {
				const code = PLACES.flat().find((code) => layout.shift[code] === letter);
				return { ...keyOf(letter), chord: code && `⇧${code.slice(3)}` };
			});
	return { rows, native: rest(NATIVE), foreign: rest(FOREIGN) };
}
