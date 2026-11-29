// Prepares the faces of the words' share cards (src/lib/server/card/) from the
// site's own WOFF2 files, into faces.generated.json: what HarfBuzz reads to
// shape a word (Noto Sans Mongolian without its outlines), the outlines
// themselves, and Commissioner as outlines, for the Cyrillic beside it. The
// Worker can read neither WOFF2 nor, with HarfBuzz's callbacks out of its
// reach, an outline from the font. `pnpm run messages` runs this.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as fontkit from 'fontkit';
import type { Faces, Line, TextFace } from '../src/lib/server/card/faces.ts';

const root = join(import.meta.dirname, '..');
const OUT = join(root, 'src/lib/server/card/faces.generated.json');
const HOST = 'toli.gege.mn';

const open = (name: string) =>
	fontkit.openSync(join(root, 'static/fonts', `${name}.woff2`)) as fontkit.Font;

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
	const tags = ['GDEF', 'GPOS', 'GSUB', 'cmap', 'head', 'hhea', 'hmtx', 'maxp'];
	const tables = tags.map((tag) => {
		const at = directory.tables[tag];
		if (!at) throw new Error(`Noto Sans Mongolian has no ${tag}`);
		return { tag, data: stream.buffer.subarray(at.offset, at.offset + at.length) };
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

function mongolian(): Faces['mongolian'] {
	const face = open('noto-sans-mongolian-3.103');
	// Reading a glyph makes fontkit unpack the WOFF2.
	face.getGlyph(0);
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
		upem: face.unitsPerEm,
		font: shapingFont(face).toString('base64'),
		outlines,
		glyphs
	};
}

const commissioner = ['latin', 'cyrillic', 'cyrillic-ext', 'latin-ext'].map((subset) =>
	open(`commissioner-${subset}-5.3.0`)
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
	const chars = [...letters, ...letters.map((l) => l.toUpperCase()), '-', ' '];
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
		mongolian: mongolian(),
		headword: textFace(600),
		lines: {
			name: line(messages.siteName, 600),
			tagline: line(messages.siteDescription, 400),
			host: line(HOST, 500)
		}
	};
	const version = createHash('sha256').update(JSON.stringify(faces)).digest('hex').slice(0, 16);
	return { version, ...faces };
}

if (import.meta.main) {
	const text = JSON.stringify(cardFaces()) + '\n';
	if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) writeFileSync(OUT, text);
}
