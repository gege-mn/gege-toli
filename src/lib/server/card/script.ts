// A line of bichig set as the page sets it: in the site's own face, and in Zuram whole when a letter
// of it is one that face lacks.

import type { ScriptFace } from './faces.ts';
import { shaper, type Shaped } from './harfbuzz.ts';

/** The units of a set line: a thousand to an em, y up from the spine. */
export const EM = 1000;

export interface Run {
	parts: { d: string; x: number; y: number; scale: number }[];
	length: number;
}

export type SetScript = (text: string) => Run;

/** The glyph of a character the face has not got: a box. */
const LACKING = 0;

function setIn(face: ScriptFace, shape: (text: string) => Shaped): SetScript {
	const scale = EM / face.upem;
	return (text) => {
		const { glyphs, advance } = shape(text);
		const parts: Run['parts'] = [];
		for (const { glyph, x, y } of glyphs) {
			if (glyph === LACKING) throw new Error('a letter the faces have not got');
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
	const [shapeOwn, shapeRare] = await Promise.all(
		[faces.own, faces.rare].map((face) =>
			shaper(
				harfbuzz,
				Uint8Array.from(atob(face.font), (c) => c.charCodeAt(0))
			)
		)
	);
	const own = setIn(faces.own, shapeOwn);
	const rare = setIn(faces.rare, shapeRare);
	const lacks = (text: string) => shapeOwn(text).glyphs.some(({ glyph }) => glyph === LACKING);
	return (text) => (lacks(text) ? rare : own)(text);
}
