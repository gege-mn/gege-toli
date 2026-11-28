// How long a spelling runs down its column, in em, so a page can set it as
// large as its column allows: guessed from its letters, then measured in the
// face once it has loaded. A column of script is a line of writing turned on
// its side, so its length is the width a canvas measures across.

const FACE = 'Noto Sans Mongolian';
const PROBE = 100;
// The hyphen is drawn as the face's own (Bichig.svelte), so it is measured as that.
const drawn = (spelling: string) => spelling.replaceAll('-', '\u1806');
const SHOWN = /[^\u180A-\u180F\u200B-\u200D\u202F]/gu;

/** A guess from the letters alone, never short. */
export const estimateLength = (spelling: string) =>
	Math.max(1, (drawn(spelling).match(SHOWN)?.length ?? 1) * 0.62);

let context: CanvasRenderingContext2D | null | undefined;

/** The length shaped in the face; the guess where it cannot be measured. */
export async function measureLength(spelling: string): Promise<number> {
	const text = drawn(spelling);
	try {
		const font = `${PROBE}px "${FACE}"`;
		const faces = await document.fonts.load(font, text);
		context ??= document.createElement('canvas').getContext('2d');
		if (!faces.length || !context) return estimateLength(spelling);
		context.font = font;
		const width = context.measureText(text).width;
		return width > 0 ? width / PROBE : estimateLength(spelling);
	} catch {
		return estimateLength(spelling);
	}
}

/**
 * How tall a word stands in a list, in em, from its letters (U+1820–U+18AA,
 * not the invisible selectors after them): about half an em a letter in Noto
 * Sans Mongolian, measured, and a little for its ends. Enough to size a row's
 * script before the face has loaded, without measuring each word.
 */
export const letterLength = (spelling: string) =>
	Math.max(
		1,
		[...spelling].filter((c) => {
			const n = c.codePointAt(0) ?? 0;
			return n >= 0x1820 && n <= 0x18aa;
		}).length
	) *
		0.48 +
	0.3;
