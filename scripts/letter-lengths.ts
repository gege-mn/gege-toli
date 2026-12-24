// Works out how long each letter runs down a column in Noto Sans Mongolian, alone, first, last
// and between letters, into src/lib/ui/lengths.json: the average over every word of the
// dictionary, shaped by HarfBuzz and shared out among its letters by least squares. With it
// `lengthOf` (src/lib/ui/length.ts) knows how large a word can be set before any face has
// loaded, so nothing on a page changes its size. Run it again when the face changes.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { shaper } from '../src/lib/server/card/harfbuzz.ts';
import { placesOf } from '../src/lib/ui/length.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'src/lib/ui/lengths.json');
/** A letter's place seen less often than this is left to the average. */
const SEEN = 40;
const ROUNDS = 60;
const FIRST_GUESS = 0.5;

const require = createRequire(import.meta.url);
const { mongolian } = JSON.parse(
	readFileSync(join(root, 'src/lib/server/card/faces.generated.json'), 'utf8')
) as { mongolian: { upem: number; font: string } };
const shape = await shaper(
	await WebAssembly.compile(readFileSync(require.resolve('harfbuzzjs/dist/harfbuzz.wasm'))),
	Uint8Array.from(atob(mongolian.font), (c) => c.charCodeAt(0))
);

const dir = join(root, 'data/words');
const words = readdirSync(dir).flatMap((file) =>
	readFileSync(join(dir, file), 'utf8')
		.split('\n')
		.filter(Boolean)
		.map((line) => (JSON.parse(line) as { bichig: string }).bichig)
);

const long = (text: string) => shape(text.replaceAll('-', '\u1806')).advance / mongolian.upem;
const rows = words.map((word) => {
	const places = new Map<string, number>();
	let left = long(word);
	for (const place of placesOf(word)) {
		places.set(place, (places.get(place) ?? 0) + 1);
		left -= FIRST_GUESS;
	}
	return { places, left };
});
const holding = new Map<string, { row: (typeof rows)[number]; times: number }[]>();
for (const row of rows)
	for (const [place, times] of row.places)
		holding.set(place, [...(holding.get(place) ?? []), { row, times }]);

const lengths = new Map([...holding.keys()].map((place) => [place, FIRST_GUESS]));
for (let round = 0; round < ROUNDS; round++)
	for (const [place, held] of holding) {
		let off = 0;
		let weight = 0.5;
		for (const { row, times } of held) {
			off += times * row.left;
			weight += times * times;
		}
		const more = off / weight;
		lengths.set(place, (lengths.get(place) ?? FIRST_GUESS) + more);
		for (const { row, times } of held) row.left -= times * more;
	}

const table = Object.fromEntries(
	[...lengths]
		.filter(([place]) => (holding.get(place)?.length ?? 0) >= SEEN)
		.sort(([a], [b]) => (a < b ? -1 : 1))
		.map(([place, length]) => [place, Math.round(length * 1000) / 1000])
);
table['20'] = Math.round((long('\u1820 \u1820') - 2 * long('\u1820')) * 1000) / 1000;
writeFileSync(OUT, JSON.stringify(table, null, '\t') + '\n');
console.log(`${Object.keys(table).length} places of ${words.length} words written`);
