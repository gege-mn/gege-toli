import { fromScript, harmonyOf, uplus } from '@gege-mn/mongol-bichig';

export type CodePoint = {
	/** Offset in code points. */
	index: number;
	cp: number;
	/** `U+1820` */
	hex: string;
	/** The character itself, or null when showing it alone would be invisible or misleading. */
	glyph: string | null;
	/** A short name for controls and spaces, the romanization for letters, else ''. */
	name: string;
};

const NAMES: Record<number, string> = {
	0x0009: 'tab',
	0x000a: 'newline',
	0x0020: 'space',
	0x00a0: 'NBSP',
	0x180a: 'nirugu',
	0x180b: 'FVS1',
	0x180c: 'FVS2',
	0x180d: 'FVS3',
	0x180e: 'MVS',
	0x180f: 'FVS4',
	0x200b: 'ZWSP',
	0x200c: 'ZWNJ',
	0x200d: 'ZWJ',
	0x202f: 'NNBSP',
	0x2060: 'WJ',
	0xfeff: 'BOM'
};

const HIDDEN = /[\p{C}\p{Z}\p{M}]/u;

/** Every code point of `script`, safe to render: no invisible character is ever a `glyph`. */
export function codePoints(script: string): CodePoint[] {
	const harmony = harmonyOf(script);
	return [...script].map((ch, index) => {
		const cp = ch.codePointAt(0) ?? 0;
		const named = NAMES[cp];
		const roman = cp >= 0x1820 && cp <= 0x18af ? fromScript(ch, harmony) : ch;
		return {
			index,
			cp,
			hex: uplus(cp),
			glyph: named !== undefined || HIDDEN.test(ch) ? null : ch,
			name: named ?? (roman !== ch ? roman : '')
		};
	});
}

/** `U+202F NNBSP`-style text for a code point, never the character itself when it is invisible. */
export function describe(c: CodePoint) {
	return c.name ? `${c.hex} ${c.name}` : c.hex;
}
