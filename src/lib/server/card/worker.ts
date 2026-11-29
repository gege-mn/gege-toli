// The renderer as the Worker has it. Vite leaves these packages out of the
// server bundle (`external` in vite.config.ts), so that wrangler bundles their
// WebAssembly as modules, the one way a Worker may load it; the dev server
// cannot load them, so this is imported only to draw a card.
import resvg from '@resvg/resvg-wasm/index_bg.wasm';
import harfbuzz from 'harfbuzzjs/dist/harfbuzz.wasm';
import type { Faces } from './faces.ts';
import { renderer } from './render.ts';

export const start = (faces: Faces) => renderer({ resvg, harfbuzz }, faces);
