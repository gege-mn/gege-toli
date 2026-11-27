// Draws the site's share card (1200 x 630, at the path src/lib/ui/card.ts
// names): the mark, the name and what the site is, in Cyrillic, in the house
// colours.
//
//   pnpm run og
//
// Run it again when the name, the tagline or the colours change, with a new
// number in card.ts's file name, so caches let the old picture go.
// The text is drawn as outlines from the self-hosted Commissioner, laid out
// here, so the picture does not depend on the fonts of the machine that draws
// it. No bichig is set on it: the script needs a real shaper.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import * as fontkit from 'fontkit';
import { ORIGIN } from '../src/lib/shell/site.ts';
import { CARD } from '../src/lib/ui/card.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'static', CARD);
const WIDTH = 1200;
const HEIGHT = 630;
const MARGIN = 96;

const messages = JSON.parse(readFileSync(join(root, 'messages/mn-MN.json'), 'utf8')) as Record<
	string,
	string
>;

// The day palette of src/routes/layout.css.
const css = readFileSync(join(root, 'src/routes/layout.css'), 'utf8');
const colour = (name: string) => {
	const found = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})\\b`, 'i'));
	if (!found) throw new Error(`layout.css has no --color-${name}`);
	return found[1];
};
const PAPER = colour('paper');
const INK = colour('ink');
const DIM = colour('dim');
const ACC = colour('acc');
const ACC_FILL = colour('acc-fill');
const ON_ACC = colour('on-acc');

// Commissioner comes in subsets (Latin, Cyrillic, and the extended ones, where Ө and Ү are):
// each character is drawn from the first subset that has it.
const faces = ['latin', 'cyrillic', 'cyrillic-ext', 'latin-ext'].map(
	(subset) =>
		fontkit.openSync(join(root, `static/fonts/commissioner-${subset}-5.3.0.woff2`)) as fontkit.Font
);

function faceFor(char: string): fontkit.Font {
	const code = char.codePointAt(0) ?? 0;
	const face = faces.find((f) => f.hasGlyphForCodePoint(code));
	if (!face) throw new Error(`Commissioner has no U+${code.toString(16).toUpperCase()}`);
	return face;
}

/** A line of text as one SVG path, its left end at `x` and its baseline at `y`, and its width. */
function line(text: string, size: number, weight: number, x: number, y: number) {
	const runs: { face: fontkit.Font; text: string }[] = [];
	for (const char of text) {
		const face = faceFor(char);
		const last = runs.at(-1);
		if (last?.face === face) last.text += char;
		else runs.push({ face, text: char });
	}
	let pen = 0;
	let d = '';
	for (const run of runs) {
		const face = run.face.getVariation({ wght: weight });
		const scale = size / face.unitsPerEm;
		const shaped = face.layout(run.text);
		shaped.glyphs.forEach((glyph, i) => {
			const at = shaped.positions[i];
			// Font units are y-up; the picture is y-down.
			const ox = x + pen + at.xOffset * scale;
			const oy = y - at.yOffset * scale;
			d += glyph.path.scale(scale, -scale).translate(ox, oy).toSVG();
			pen += at.xAdvance * scale;
		});
	}
	return { d, width: pen };
}

const name = messages.siteName;
const tagline = messages.siteDescription;
const host = new URL(ORIGIN).host;

const MARK = 136;
const title = line(name, 132, 600, MARGIN, 392);
const lead = line(tagline, 48, 400, MARGIN, 470);
const address = line(host, 34, 500, MARGIN, HEIGHT - MARGIN + 14);

for (const [what, l] of Object.entries({ title, lead, address })) {
	if (MARGIN + l.width > WIDTH - MARGIN) {
		throw new Error(
			`The ${what} runs ${Math.round(MARGIN + l.width - (WIDTH - MARGIN))}px too long`
		);
	}
}

// The mark, as src/lib/ui/Mark.svelte draws it on its 32-unit tile.
const k = MARK / 32;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${PAPER}"/>
<g transform="translate(${MARGIN} ${MARGIN}) scale(${k})">
<rect width="32" height="32" rx="9" fill="${ACC_FILL}"/>
<path d="M17 6.5v17.5c0 1.9-1.3 2.9-3.4 2.6M17 10.5h-4.5M17 15.5h-4.5M17 20.5h-3" fill="none" stroke="${ON_ACC}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</g>
<path d="${title.d}" fill="${INK}"/>
<path d="${lead.d}" fill="${DIM}"/>
<path d="${address.d}" fill="${ACC}"/>
</svg>`;

const png = new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
writeFileSync(OUT, png);
console.log(`${OUT.slice(root.length + 1)}: ${WIDTH} x ${HEIGHT}, ${png.length} bytes`);
