/** What scripts/card-faces.ts writes into faces.generated.json, in font units, y up. */
export interface Faces {
	/** A hash of the rest: a card drawn with other faces is another card. */
	version: string;
	/** The site's own face, and Zuram for what that one lacks. */
	script: { own: ScriptFace; rare: ScriptFace };
	headword: TextFace;
	lines: { name: Line; host: Line };
}

export interface ScriptFace {
	/** How many units make an em as the page sets the face (`size-adjust` in layout.css). */
	upem: number;
	/** How high over the baseline the spine runs. */
	spine: number;
	/** The tables HarfBuzz reads, as a font file in base64. */
	font: string;
	/** The distinct outlines, and each glyph's place among them. */
	outlines: string[];
	glyphs: number[];
}

export interface TextFace {
	upem: number;
	/** By letter: its advance and its outline. */
	glyphs: Record<string, { a: number; d: string }>;
	/** By pair of letters: what is added to the first one's advance. */
	kerning: Record<string, number>;
}

export interface Line {
	upem: number;
	width: number;
	d: string;
}
