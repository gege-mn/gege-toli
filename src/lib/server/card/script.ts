// A line of bichig set as the page sets it: in the site's own face, with Zuram's hyphen, and in
// Zuram whole when a letter of it is one the site's face lacks.

import { isRare } from '#lib/shell/faces.ts';
import type { ScriptFace } from './faces.ts';
import { shaper, type Shaped } from './harfbuzz.ts';

/** The units of a set line: a thousand to an em, y up from the spine. */
export const EM = 1000;

export interface Run {
	parts: { d: string; x: number; y: number; scale: number }[];
	length: number;
}

export type SetScript = (text: string) => Run;

const HYPHEN = '\u1806';

function setIn(face: ScriptFace, shape: (text: string) => Shaped): SetScript {
	const scale = EM / face.upem;
	return (text) => {
		const { glyphs, advance } = shape(text);
		const parts: Run['parts'] = [];
		for (const { glyph, x, y } of glyphs) {
			// Glyph 0 is the box of a character the face has not got.
			if (glyph === 0) throw new Error('a letter the faces have not got');
			const d = face.outlines[face.glyphs[glyph]];
			if (d) parts.push({ d, x: x * scale, y: (y - face.spine) * scale, scale });
		}
		return { parts, length: advance * scale };
	};
}

export async function setter(
	harfbuzz: WebAssembly.Module,
	faces: { own: ScriptFace; rare: ScriptFace }
): Promise<SetScript> {
	const [own, rare] = await Promise.all(
		[faces.own, faces.rare].map(async (face) => {
			const font = Uint8Array.from(atob(face.font), (c) => c.charCodeAt(0));
			return setIn(face, await shaper(harfbuzz, font));
		})
	);
	return (text) => {
		if (isRare(text)) return rare(text);
		const line: Run = { parts: [], length: 0 };
		for (const piece of text.split(/(\u1806)/)) {
			if (!piece) continue;
			const { parts, length } = (piece === HYPHEN ? rare : own)(piece);
			for (const part of parts) line.parts.push({ ...part, x: part.x + line.length });
			line.length += length;
		}
		return line;
	};
}
