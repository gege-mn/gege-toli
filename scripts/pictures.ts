// Draws the site's own pictures into static/: its share card (1200 x 630, at the path
// src/lib/ui/card.ts names) as an entry's is drawn, the script's own name standing in it with the
// site's name and what the site is beside it; and the icons, the mark on a tile of the accent.
//
//   pnpm run pictures
//
// Run it again when the mark, the name, the tagline, the colours or the face change. A changed
// card takes a new number in card.ts's file name, so caches let the old picture go.

import { Resvg } from '@resvg/resvg-wasm';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { PALETTE } from '../src/lib/server/card/draw.ts';
import { renderer } from '../src/lib/server/card/render.ts';
import { MARK, MARK_SIDE } from '../src/lib/shell/mark.ts';
import { CARD } from '../src/lib/ui/card.ts';
import { cardFaces, harfbuzz } from './card-faces.ts';

const root = join(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const messages = (locale: string) =>
	JSON.parse(readFileSync(join(root, `messages/${locale}.json`), 'utf8')) as Record<string, string>;

function write(name: string, data: string | Uint8Array) {
	writeFileSync(join(root, 'static', name), data);
	console.log(`static/${name}: ${data.length} bytes`);
}

const resvg = await WebAssembly.compile(
	readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm'))
);
const { png } = await renderer({ resvg, harfbuzz: await harfbuzz() }, cardFaces());
const { siteName, siteDescription } = messages('mn-MN');
write(
	CARD.slice(1),
	png({ bichig: messages('mn-Mong').scriptName, cyrillic: siteName, note: siteDescription })
);

/** The mark on its tile, `side` of the tile's 32 units large; iOS rounds a touch icon itself. */
function tile(side: number, radius: number): string {
	const at = (32 - side) / 2;
	const scale = +(side / MARK_SIDE).toFixed(4);
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="${PALETTE.acc}"/><path transform="translate(${at} ${at}) scale(${scale})" fill="${PALETTE.paper}" d="${MARK}"/></svg>`;
}

const drawn = (svg: string, width: number) =>
	new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();

/** An .ico of PNGs: a header, a 16-byte entry for each, then the pictures. */
function ico(sizes: number[], svg: string): Uint8Array {
	const pictures = sizes.map((size) => Buffer.from(drawn(svg, size)));
	const head = Buffer.alloc(6 + 16 * sizes.length);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(sizes.length, 4);
	let at = head.length;
	sizes.forEach((size, i) => {
		const entry = 6 + 16 * i;
		head.writeUInt8(size, entry);
		head.writeUInt8(size, entry + 1);
		head.writeUInt16LE(1, entry + 4);
		head.writeUInt16LE(32, entry + 6);
		head.writeUInt32LE(pictures[i].length, entry + 8);
		head.writeUInt32LE(at, entry + 12);
		at += pictures[i].length;
	});
	return Buffer.concat([head, ...pictures]);
}

const icon = tile(22, 8);
write('favicon.svg', icon + '\n');
write('favicon.ico', ico([16, 32, 48], icon));
write('apple-touch-icon.png', drawn(tile(18, 0), 180));
