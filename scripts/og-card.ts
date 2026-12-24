// Draws the site's share card (1200 x 630, at the path src/lib/ui/card.ts names) as an entry's is
// drawn: the script's own name standing in it, the site's name and what the site is beside it.
//
//   pnpm run og
//
// Run it again when the name, the tagline or the colours change, with a new number in card.ts's
// file name, so caches let the old picture go.

import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { renderer } from '../src/lib/server/card/render.ts';
import { CARD } from '../src/lib/ui/card.ts';
import { cardFaces } from './card-faces.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'static', CARD);
const require = createRequire(import.meta.url);
const compiled = (path: string) => WebAssembly.compile(readFileSync(require.resolve(path)));
const messages = (locale: string) =>
	JSON.parse(readFileSync(join(root, `messages/${locale}.json`), 'utf8')) as Record<string, string>;

const { siteName, siteDescription } = messages('mn-MN');
const [resvg, harfbuzz] = await Promise.all([
	compiled('@resvg/resvg-wasm/index_bg.wasm'),
	compiled('harfbuzzjs/dist/harfbuzz.wasm')
]);
const { png } = await renderer({ resvg, harfbuzz }, cardFaces());
const card = png({
	bichig: messages('mn-Mong').scriptName,
	cyrillic: siteName,
	note: siteDescription
});
writeFileSync(OUT, card);
console.log(`${OUT.slice(root.length + 1)}: ${card.length} bytes`);
