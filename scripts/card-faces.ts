// Prepares the faces of the words' share cards (src/lib/server/card/) from the
// site's own WOFF2 files, into faces.generated.json: what HarfBuzz reads to
// shape a word (the script's faces without their outlines), the outlines
// themselves, and Commissioner as outlines, for the Cyrillic beside it. The
// Worker can read neither WOFF2 nor, with HarfBuzz's callbacks out of its
// reach, an outline from the font. Then the word that shows each face where the
// reader chooses one (src/lib/shell/Faces.svelte), as an outline too, so that
// no page loads a face only to show it. `pnpm run messages` runs this.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { toScript } from '@gege-mn/mongol-bichig';
import * as fontkit from 'fontkit';
import type { Faces, Line, ScriptFace, TextFace } from '../src/lib/server/card/faces.ts';
import { EM, setter } from '../src/lib/server/card/script.ts';
import { DEFAULT_FACE, FACES, type FaceId } from '../src/lib/shell/faces.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'src/lib/server/card/faces.generated.json');
const SAMPLES = join(root, 'src/lib/shell/samples.generated.json');
const SAMPLE = toScript('mongγul');
const HOST = 'toli.gege.mn';
const NIRUGU = 0x180a;

const open = (file: string) => fontkit.openSync(join(root, 'static/fonts', file)) as fontkit.Font;

const LETTER: Record<string, string> = {
	moveTo: 'M',
	lineTo: 'L',
	quadraticCurveTo: 'Q',
	bezierCurveTo: 'C',
	closePath: 'Z'
};
const round = (n: number) => Math.round(n * 10) / 10;
const outline = (path: fontkit.Path) =>
	path.commands.map((c) => LETTER[c.command] + c.args.map(round).join(' ')).join('');

/** The tables a shaper needs, as a font file of their own. */
function shapingFont(face: fontkit.Font): Buffer {
	const { stream, directory } = face as unknown as {
		stream: { buffer: Uint8Array };
		directory: { tables: Record<string, { offset: number; length: number } | undefined> };
	};
	// Bulga and CMs place no glyph against another, so they have no GPOS.
	const tags = ['GDEF', 'GPOS', 'GSUB', 'cmap', 'head', 'hhea', 'hmtx', 'maxp'];
	const tables = tags.flatMap((tag) => {
		const at = directory.tables[tag];
		if (!at && tag !== 'GPOS') throw new Error(`the face has no ${tag}`);
		return at ? [{ tag, data: stream.buffer.subarray(at.offset, at.offset + at.length) }] : [];
	});
	const header = Buffer.alloc(12 + 16 * tables.length);
	header.writeUInt32BE(0x00010000, 0);
	header.writeUInt16BE(tables.length, 4);
	const parts: Buffer[] = [header];
	let offset = header.length;
	tables.forEach(({ tag, data }, i) => {
		header.write(tag, 12 + 16 * i, 'latin1');
		header.writeUInt32BE(offset, 12 + 16 * i + 8);
		header.writeUInt32BE(data.length, 12 + 16 * i + 12);
		const padded = Buffer.alloc((data.length + 3) & ~3);
		padded.set(data);
		parts.push(padded);
		offset += padded.length;
	});
	return Buffer.concat(parts);
}

/** How large the page sets a face, against its own em. */
function adjusted(family: string): number {
	const css = readFileSync(join(root, 'src/routes/layout.css'), 'utf8');
	const rule = css.split('@font-face').find((r) => r.includes(`font-family: '${family}';`));
	if (!rule) throw new Error(`layout.css has no ${family}`);
	return Number(/size-adjust: ([\d.]+)%/.exec(rule.split('}')[0])?.[1] ?? 100) / 100;
}

export function scriptFace(id: FaceId): ScriptFace {
	const { file, family } = FACES.find((f) => f.id === id)!;
	const face = open(file);
	// Reading a glyph makes fontkit unpack the WOFF2.
	face.getGlyph(0);
	const { minY, maxY } = face.glyphForCodePoint(NIRUGU).bbox;
	const outlines: string[] = [];
	const known = new Map<string, number>();
	const glyphs = Array.from({ length: face.numGlyphs }, (_, id) => {
		const d = outline(face.getGlyph(id).path);
		let at = known.get(d);
		if (at === undefined) {
			known.set(d, (at = outlines.length));
			outlines.push(d);
		}
		return at;
	});
	return {
		upem: face.unitsPerEm / adjusted(family),
		spine: (minY + maxY) / 2,
		font: shapingFont(face).toString('base64'),
		outlines,
		glyphs
	};
}

const commissioner = ['latin', 'cyrillic', 'cyrillic-ext', 'latin-ext'].map((subset) =>
	open(`commissioner-${subset}-5.3.0.woff2`)
);

function subsetOf(char: string): number {
	const code = char.codePointAt(0) ?? 0;
	const at = commissioner.findIndex((f) => f.hasGlyphForCodePoint(code));
	if (at < 0) throw new Error(`Commissioner has no U+${code.toString(16).toUpperCase()}`);
	return at;
}

/** A word's letters one by one, with the kerning between those of one subset. */
function textFace(weight: number): TextFace {
	const letters = [...'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя'];
	const chars = [...letters, ...letters.map((l) => l.toUpperCase()), ...'-,\u2019 '];
	const faces = commissioner.map((f) => f.getVariation({ wght: weight }));
	const glyphs: TextFace['glyphs'] = {};
	const kerning: TextFace['kerning'] = {};
	for (const a of chars) {
		const face = faces[subsetOf(a)];
		const { glyphs: set, positions } = face.layout(a);
		glyphs[a] = { a: round(positions[0].xAdvance), d: outline(set[0].path) };
		for (const b of chars) {
			if (subsetOf(b) !== subsetOf(a)) continue;
			const pair = face.layout(a + b);
			if (pair.positions.length !== 2) continue;
			const by = round(pair.positions[0].xAdvance - positions[0].xAdvance);
			if (by !== 0) kerning[a + b] = by;
		}
	}
	return { upem: faces[0].unitsPerEm, glyphs, kerning };
}

function line(text: string, weight: number): Line {
	let width = 0;
	let d = '';
	for (const [run] of runs(text)) {
		const face = commissioner[subsetOf(run[0])].getVariation({ wght: weight });
		const shaped = face.layout(run);
		shaped.glyphs.forEach((glyph, i) => {
			const at = shaped.positions[i];
			d += outline(glyph.path.translate(width + at.xOffset, at.yOffset));
			width += at.xAdvance;
		});
	}
	return { d, width: round(width), upem: commissioner[0].unitsPerEm };
}

function runs(text: string): string[][] {
	const out: string[][] = [];
	for (const char of text) {
		const last = out.at(-1);
		if (last && subsetOf(last[0][0]) === subsetOf(char)) last[0] += char;
		else out.push([char]);
	}
	return out;
}

export function cardFaces(): Faces {
	const messages = JSON.parse(readFileSync(join(root, 'messages/mn-MN.json'), 'utf8')) as Record<
		string,
		string
	>;
	const faces = {
		script: { own: scriptFace(DEFAULT_FACE), rare: scriptFace('zuram') },
		headword: textFace(600),
		lines: {
			name: line(messages.siteName, 600),
			host: line(HOST, 500)
		}
	};
	const version = createHash('sha256').update(JSON.stringify(faces)).digest('hex').slice(0, 16);
	return { version, ...faces };
}

export const harfbuzz = () =>
	WebAssembly.compile(
		readFileSync(createRequire(import.meta.url).resolve('harfbuzzjs/dist/harfbuzz.wasm'))
	);

/** The sample word in each face, standing in its column: one outline, its spine at x = 0. */
async function samples(): Promise<Record<string, { d: string; box: number[] }>> {
	const module = await harfbuzz();
	const drawn = await Promise.all(
		FACES.map(async ({ id }) => {
			const own = scriptFace(id);
			const { parts, length } = (await setter(module, { own, rare: own }))(SAMPLE);
			let [left, right] = [0, 0];
			// A quarter turn: along the line is down the column, up from the spine is right of it.
			const d = parts
				.map((part) =>
					part.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, along: string, up: string) => {
						const x = Math.round(+up * part.scale + part.y);
						left = Math.min(left, x);
						right = Math.max(right, x);
						return `${x} ${Math.round(+along * part.scale + part.x)}`;
					})
				)
				.join('');
			const box: number[] = [left, 0, right - left, Math.round(length)];
			return [id, { d, box }] as const;
		})
	);
	return Object.fromEntries(drawn);
}

const write = (file: string, data: unknown) => {
	const text = JSON.stringify(data) + '\n';
	if (!existsSync(file) || readFileSync(file, 'utf8') !== text) writeFileSync(file, text);
};

if (import.meta.main) {
	write(OUT, cardFaces());
	write(SAMPLES, { em: EM, ...(await samples()) });
}
