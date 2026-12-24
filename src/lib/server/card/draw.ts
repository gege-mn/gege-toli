// The share card of one word, as SVG, laid out as its page is: the word standing large at the
// left on bare paper, what it is in Cyrillic beside it, and at the foot, under the shelf's edge,
// whose dictionary it is. The site's own card (scripts/og-card.ts) is drawn by it too.

import { MARK, MARK_SIDE } from '#lib/shell/mark.ts';
import { columnsOf } from '#lib/ui/length.ts';
import type { Faces, Line, TextFace } from './faces.ts';
import type { Shaped } from './harfbuzz.ts';

export const WIDTH = 1200;
export const HEIGHT = 630;

/** The day palette of src/routes/layout.css; card.spec.ts holds the two together. */
export const PALETTE = {
	paper: '#f5f2ea',
	ink: '#14110d',
	dim: '#6a6355',
	acc: '#6d28d9'
};
const EDGE = '#d8d2c4';

const MARGIN = 72;
/** The shelf's edge. */
const FOOT = 516;
const SCRIPT = { max: 150, long: FOOT - 2 * 48, wide: 380, columns: 4 };
/** How far one column of a phrase stands from the next, in em. */
const LEADING = 1.2;
const LEFT = MARGIN + SCRIPT.wide + 48;
const ROOM = WIDTH - LEFT - MARGIN;
const HEADWORD = { max: 116, lines: 4, leading: 1.12 };
const NOTE = 40;

export interface CardWord {
	bichig: string;
	cyrillic: string;
	/** What it is, in a word or two under it. */
	note?: string;
}

const fixed = (n: number) => +n.toFixed(3);

/** Extents of outlines from their points, control points and all. */
class Box {
	left = Infinity;
	right = -Infinity;
	low = Infinity;
	high = -Infinity;

	add(d: string, x: number, y: number) {
		const points = d.match(/-?\d+(?:\.\d+)?/g) ?? [];
		for (let i = 0; i + 1 < points.length; i += 2) {
			this.left = Math.min(this.left, +points[i] + x);
			this.right = Math.max(this.right, +points[i] + x);
			this.low = Math.min(this.low, +points[i + 1] + y);
			this.high = Math.max(this.high, +points[i + 1] + y);
		}
	}
}

/** The spelling in as many columns as let it be largest, its ink in the middle of its room. */
function script(bichig: string, face: Faces['mongolian'], shape: (text: string) => Shaped): string {
	const long = (text: string) => shape(text).advance / face.upem;
	const words = bichig.split(' ').length;
	let best = { lines: [bichig], size: 0 };
	for (let n = 1; n <= Math.min(SCRIPT.columns, words); n++) {
		const { lines, length } = columnsOf(bichig, n, long);
		const size = Math.min(SCRIPT.max, SCRIPT.long / length, SCRIPT.wide / (n * LEADING));
		if (size > best.size) best = { lines, size };
	}
	const box = new Box();
	let paths = '';
	best.lines.forEach((line, column) => {
		// The first column stands at the left: up, once the line is turned a quarter clockwise.
		const up = column * LEADING * face.upem;
		for (const { glyph, x, y } of shape(line).glyphs) {
			// Glyph 0 is the box of a character the face has not got.
			if (glyph === 0) throw new Error('a letter Noto Sans Mongolian has not got');
			const d = face.outlines[face.glyphs[glyph]];
			if (!d) continue;
			box.add(d, x, y + up);
			paths += `<path transform="translate(${x} ${fixed(y + up)})" d="${d}"/>`;
		}
	});
	if (!paths) throw new Error('nothing to draw');
	const k = Math.min(
		best.size / face.upem,
		SCRIPT.long / (box.right - box.left),
		SCRIPT.wide / (box.high - box.low)
	);
	// A quarter turn takes the line's y-up (x, y) to the picture's (y, x).
	const x = MARGIN + SCRIPT.wide / 2 - ((box.high + box.low) / 2) * k;
	const y = FOOT / 2 - ((box.left + box.right) / 2) * k;
	return `<g transform="matrix(0 ${fixed(k)} ${fixed(k)} 0 ${fixed(x)} ${fixed(y)})">${paths}</g>`;
}

function set(text: string, face: TextFace): Line {
	let width = 0;
	let d = '';
	const chars = [...text];
	chars.forEach((char, i) => {
		const glyph = face.glyphs[char];
		if (!glyph) throw new Error(`no letter U+${char.codePointAt(0)?.toString(16)}`);
		d += `<path transform="translate(${fixed(width)} 0)" d="${glyph.d}"/>`;
		width += glyph.a + (face.kerning[char + chars[i + 1]] ?? 0);
	});
	return { d, width, upem: face.upem };
}

const sizeOf = (lines: Line[], max: number) =>
	Math.min(max, ...lines.map((line) => (ROOM * line.upem) / line.width));

/** In as few lines, broken at spaces and hyphens, as let it be largest. */
function headword(text: string, face: TextFace): Line[] {
	const parts = text.match(/[^- ]+[- ]?/g) ?? [text];
	let best = [set(text, face)];
	for (let n = 2; n <= Math.min(HEADWORD.lines, parts.length); n++) {
		// The parts shared out so that the longest line is as short as it can be.
		const { lines } = columnsOf(parts.map((_, i) => i).join(' '), n, (line) =>
			line.split(' ').reduce((sum, i) => sum + set(parts[+i], face).width / face.upem, 0)
		);
		const drawn = lines.map((line) =>
			set(
				line
					.split(' ')
					.map((i) => parts[+i])
					.join('')
					.trimEnd(),
				face
			)
		);
		if (sizeOf(drawn, HEADWORD.max) > sizeOf(best, HEADWORD.max) * 1.05) best = drawn;
	}
	return best;
}

const draw = (line: Line, size: number, x: number, baseline: number, colour: string) => {
	const k = fixed(size / line.upem);
	const body = line.d.startsWith('<') ? line.d : `<path d="${line.d}"/>`;
	return `<g fill="${colour}" transform="matrix(${k} 0 0 ${-k} ${fixed(x)} ${fixed(baseline)})">${body}</g>`;
};

export function drawCard(
	{ bichig, cyrillic, note }: CardWord,
	{ mongolian, headword: face, lines }: Faces,
	shape: (text: string) => Shaped
): string {
	const c = PALETTE;
	const own = headword(cyrillic, face);
	const size = sizeOf(own, HEADWORD.max);
	const under = note === undefined ? undefined : set(note, face);
	const noteSize = under && sizeOf([under], NOTE);
	const pitch = size * HEADWORD.leading;
	const block = size * 0.72 + pitch * (own.length - 1) + (under ? 36 + NOTE * 0.72 : 0);
	const first = (FOOT - block) / 2 + size * 0.72;
	const words = own.map((line, i) => draw(line, size, LEFT, first + i * pitch, c.ink));
	if (under && noteSize)
		words.push(
			draw(under, noteSize, LEFT, first + (own.length - 1) * pitch + 36 + NOTE * 0.72, c.dim)
		);
	const foot = HEIGHT - 44;
	const host = 30;
	const mark = 40;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${c.paper}"/>
<g fill="${c.ink}">${script(bichig, mongolian, shape)}</g>
${words.join('\n')}
<rect y="${FOOT}" width="${WIDTH}" height="2" fill="${EDGE}"/>
<rect x="${LEFT}" y="${FOOT - 2}" width="96" height="6" fill="${c.acc}"/>
<path fill="${c.ink}" transform="translate(${LEFT} ${foot - 34}) scale(${fixed(mark / MARK_SIDE)})" d="${MARK}"/>
${draw(lines.name, 40, LEFT + mark + 18, foot, c.ink)}
${draw(lines.host, host, WIDTH - MARGIN - (lines.host.width * host) / lines.host.upem, foot, c.dim)}
</svg>`;
}
