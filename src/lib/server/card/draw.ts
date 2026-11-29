// The share card of one word, as SVG: its spelling standing in a violet
// panel, its Cyrillic beside it, and under that whose dictionary it is, in the
// house colours and type of the site's own card (scripts/og-card.ts).

import type { Faces, Line, TextFace } from './faces.ts';
import type { Shaped } from './harfbuzz.ts';

export const WIDTH = 1200;
export const HEIGHT = 630;

// The day palette of src/routes/layout.css; draw.spec.ts holds the two together.
export const PALETTE = {
	paper: '#f5f2ea',
	ink: '#14110d',
	dim: '#6a6355',
	acc: '#6d28d9',
	'acc-fill': '#6d28d9',
	'on-acc': '#f5f2ea'
};

const PANEL = 380;
const MARGIN = 72;
const SCRIPT_MAX = 150;
const LEFT = PANEL + MARGIN;
const ROOM = WIDTH - LEFT - MARGIN;
const HEADWORD_MAX = 124;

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

/** The spelling, turned a quarter clockwise, its ink in the middle of the panel. */
function script(shaped: Shaped, face: Faces['mongolian']): string {
	const box = new Box();
	let paths = '';
	for (const { glyph, x, y } of shaped.glyphs) {
		// Glyph 0 is the box of a character the face has not got.
		if (glyph === 0) throw new Error('a letter Noto Sans Mongolian has not got');
		const d = face.outlines[face.glyphs[glyph]];
		if (!d) continue;
		box.add(d, x, y);
		paths += `<path transform="translate(${x} ${y})" d="${d}"/>`;
	}
	if (!paths) throw new Error('nothing to draw');
	const k = Math.min(
		SCRIPT_MAX / face.upem,
		(HEIGHT - 2 * MARGIN) / (box.right - box.left),
		(PANEL - 2 * MARGIN) / (box.high - box.low)
	);
	// A quarter turn takes the line's y-up (x, y) to the picture's (y, x).
	const x = PANEL / 2 - ((box.high + box.low) / 2) * k;
	const y = HEIGHT / 2 - ((box.left + box.right) / 2) * k;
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

/** In one line, or in two at the hyphen or space nearest the middle when that lets it be larger. */
function headword(text: string, face: TextFace): Line[] {
	const whole = [set(text, face)];
	if (sizeOf(whole) === HEADWORD_MAX) return whole;
	const breaks = [...text.matchAll(/[- ]/g)].map((match) => match.index);
	if (breaks.length === 0) return whole;
	const at = breaks.reduce((a, b) =>
		Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a
	);
	const lines = [text.slice(0, at + 1).trimEnd(), text.slice(at + 1)].map((part) =>
		set(part, face)
	);
	return sizeOf(lines) > sizeOf(whole) ? lines : whole;
}

const sizeOf = (lines: Line[]) =>
	Math.min(HEADWORD_MAX, ...lines.map((line) => (ROOM * line.upem) / line.width));

const draw = (line: Line, size: number, baseline: number, colour: string) => {
	const k = fixed(size / line.upem);
	const body = line.d.startsWith('<') ? line.d : `<path d="${line.d}"/>`;
	return `<g fill="${colour}" transform="matrix(${k} 0 0 ${-k} ${LEFT} ${fixed(baseline)})">${body}</g>`;
};

export function drawCard(
	word: { cyrillic: string; shaped: Shaped },
	{ mongolian, headword: face, lines }: Faces
): string {
	const c = PALETTE;
	const own = headword(word.cyrillic, face);
	const size = sizeOf(own);
	const top = MARGIN + 84;
	// The word stands between the mark and the three lines at the foot.
	const block = size * (0.72 + 1.06 * (own.length - 1));
	const first = top + (HEIGHT - 236 - top - block) / 2 + size * 0.72;
	const words = own.map((line, i) => draw(line, size, first + i * size * 1.06, c.ink)).join('\n');
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${c.paper}"/>
<rect width="${PANEL}" height="${HEIGHT}" fill="${c['acc-fill']}"/>
<g fill="${c['on-acc']}">${script(word.shaped, mongolian)}</g>
<g transform="translate(${WIDTH - MARGIN - 84} ${MARGIN}) scale(${84 / 32})">
<rect width="32" height="32" rx="9" fill="${c['acc-fill']}"/>
<path d="M17 6.5v17.5c0 1.9-1.3 2.9-3.4 2.6M17 10.5h-4.5M17 15.5h-4.5M17 20.5h-3" fill="none" stroke="${c['on-acc']}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</g>
${words}
${draw(lines.name, 44, HEIGHT - MARGIN - 106, c.ink)}
${draw(lines.tagline, 34, HEIGHT - MARGIN - 54, c.dim)}
${draw(lines.host, 32, HEIGHT - MARGIN, c.acc)}
</svg>`;
}
