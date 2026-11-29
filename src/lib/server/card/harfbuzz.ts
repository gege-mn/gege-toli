// HarfBuzz (harfbuzzjs's harfbuzz.wasm), called directly: the package's own
// JavaScript compiles the WebAssembly from bytes and makes functions at run
// time, and a Worker may do neither.

/** One glyph of a shaped line, in font units: its id and where it stands. */
export interface Placed {
	glyph: number;
	x: number;
	y: number;
}

export interface Shaped {
	glyphs: Placed[];
	advance: number;
}

interface Exports extends WebAssembly.Exports {
	memory: WebAssembly.Memory;
	__wasm_call_ctors: () => void;
	malloc: (size: number) => number;
	free: (at: number) => void;
	hb_blob_create: (at: number, n: number, mode: number, user: number, done: number) => number;
	hb_face_create: (blob: number, index: number) => number;
	hb_font_create: (face: number) => number;
	hb_buffer_create: () => number;
	hb_buffer_destroy: (buffer: number) => void;
	hb_buffer_add_utf16: (b: number, at: number, n: number, from: number, count: number) => void;
	hb_buffer_guess_segment_properties: (buffer: number) => void;
	hb_shape: (font: number, buffer: number, features: number, count: number) => void;
	hb_buffer_get_length: (buffer: number) => number;
	hb_buffer_get_glyph_infos: (buffer: number, length: number) => number;
	hb_buffer_get_glyph_positions: (buffer: number, length: number) => number;
}

const READONLY = 1;
/** hb_glyph_info_t and hb_glyph_position_t are both five 32-bit fields. */
const FIELDS = 5;

/** A shaper of one font, given as the bytes of a font file. */
export async function shaper(
	module: WebAssembly.Module,
	font: Uint8Array
): Promise<(text: string) => Shaped> {
	const stop = () => {
		throw new Error('HarfBuzz stopped');
	};
	const instance = await WebAssembly.instantiate(module, {
		wasi_snapshot_preview1: { proc_exit: stop },
		env: {
			_abort_js: stop,
			_emscripten_runtime_keepalive_clear: () => undefined,
			_setitimer_js: () => 0,
			emscripten_resize_heap: (bytes: number) => {
				try {
					hb.memory.grow(Math.ceil((bytes - hb.memory.buffer.byteLength) / 65536));
					return 1;
				} catch {
					return 0;
				}
			}
		}
	});
	const hb = instance.exports as Exports;
	hb.__wasm_call_ctors();

	// Kept for as long as the font is: the blob reads it in place.
	const at = hb.malloc(font.length);
	new Uint8Array(hb.memory.buffer, at, font.length).set(font);
	const face = hb.hb_font_create(
		hb.hb_face_create(hb.hb_blob_create(at, font.length, READONLY, 0, 0), 0)
	);

	return (text) => {
		const chars = hb.malloc(Math.max(2, text.length * 2));
		const buffer = hb.hb_buffer_create();
		try {
			const units = new Uint16Array(hb.memory.buffer, chars, text.length);
			for (let i = 0; i < text.length; i++) units[i] = text.charCodeAt(i);
			hb.hb_buffer_add_utf16(buffer, chars, text.length, 0, text.length);
			hb.hb_buffer_guess_segment_properties(buffer);
			hb.hb_shape(face, buffer, 0, 0);
			const n = hb.hb_buffer_get_length(buffer);
			const infos = hb.hb_buffer_get_glyph_infos(buffer, 0);
			const positions = hb.hb_buffer_get_glyph_positions(buffer, 0);
			const glyph = new Uint32Array(hb.memory.buffer, infos, n * FIELDS);
			const place = new Int32Array(hb.memory.buffer, positions, n * FIELDS);
			let advance = 0;
			const glyphs = Array.from({ length: n }, (_, i) => {
				const p = i * FIELDS;
				const one = { glyph: glyph[p], x: advance + place[p + 2], y: place[p + 3] };
				advance += place[p];
				return one;
			});
			return { glyphs, advance };
		} finally {
			hb.hb_buffer_destroy(buffer);
			hb.free(chars);
		}
	};
}
