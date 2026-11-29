import { initWasm, Resvg } from '@resvg/resvg-wasm';
import { drawCard } from './draw.ts';
import type { Faces } from './faces.ts';
import { shaper, type Shaped } from './harfbuzz.ts';

export interface Modules {
	resvg: WebAssembly.Module;
	harfbuzz: WebAssembly.Module;
}

export interface CardWord {
	bichig: string;
	cyrillic: string;
}

export interface Renderer {
	version: string;
	png: (word: CardWord) => Uint8Array;
}

// `initWasm` may be called once only, and throws on a second call.
let started: Promise<void> | undefined;
function startResvg(module: WebAssembly.Module): Promise<void> {
	started ??= initWasm(module).catch((error: unknown) => {
		started = undefined;
		throw error;
	});
	return started;
}

/** A hyphen inside a word is drawn as U+1806, as on the page (src/lib/ui/Bichig.svelte). */
const drawn = (bichig: string) => bichig.replaceAll('-', '᠆');

export async function renderer(modules: Modules, faces: Faces): Promise<Renderer> {
	const font = Uint8Array.from(atob(faces.mongolian.font), (c) => c.charCodeAt(0));
	const [shape] = await Promise.all([shaper(modules.harfbuzz, font), startResvg(modules.resvg)]);
	return {
		version: faces.version,
		png: ({ bichig, cyrillic }) => {
			const shaped: Shaped = shape(drawn(bichig));
			const resvg = new Resvg(drawCard({ cyrillic, shaped }, faces), {
				font: { loadSystemFonts: false }
			});
			try {
				const image = resvg.render();
				try {
					return image.asPng();
				} finally {
					image.free();
				}
			} finally {
				resvg.free();
			}
		}
	};
}
