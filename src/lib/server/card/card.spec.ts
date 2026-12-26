import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { toScript } from '@gege-mn/mongol-bichig';
import { freshDb } from '../test/db.ts';
import { routeEvent } from '../test/route.ts';
import { clear, seedReal } from '../test/words.ts';
import { DEFAULT_FACE } from '#lib/shell/faces.ts';
import { CARD } from '#lib/ui/card.ts';
import { scriptFace } from '../../../../scripts/card-faces.ts';
import { drawCard, HEIGHT, PALETTE, WIDTH } from './draw.ts';
import json from './faces.generated.json';
import type { Faces } from './faces.ts';
import { renderer } from './render.ts';
import { setter, type SetScript } from './script.ts';

const faces: Faces = json;
const require = createRequire(import.meta.url);
const compiled = (path: string) => WebAssembly.compile(readFileSync(require.resolve(path)));
const harfbuzz = await compiled('harfbuzzjs/dist/harfbuzz.wasm');
const resvg = await compiled('@resvg/resvg-wasm/index_bg.wasm');
const start = (set: Faces) => renderer({ resvg, harfbuzz }, set);

let set: SetScript;
beforeAll(async () => {
	set = await setter(harfbuzz, faces.script);
});

const size = (png: Uint8Array) => {
	const view = new DataView(png.buffer, png.byteOffset);
	return [view.getUint32(16), view.getUint32(20)];
};

describe('a line of the script', () => {
	const drawn = (text: string) => set(text).parts.map((part) => part.d);

	it('joins letters: one stands otherwise alone than in a word', () => {
		const alone = drawn('ᠨ');
		expect(alone.length).toBeGreaterThan(0);
		expect(drawn(toScript('nom')).slice(0, alone.length)).not.toEqual(alone);
	});

	it('heeds the selectors and the connector, which no letter shows', () => {
		expect(drawn(toScript('čimay1i'))).not.toEqual(drawn(toScript('čimayi')));
		expect(drawn(toScript('ey-e'))).not.toEqual(drawn(toScript('eye')));
	});

	it('is Zuram’s whole when the face lacks a letter, and only then', async () => {
		const { own, rare } = faces.script;
		const zuram = await setter(harfbuzz, { own: rare, rare });
		const urga = await setter(harfbuzz, { own: scriptFace('urga'), rare });
		const [nom, loan, foreign] = [toScript('nom'), '\u183Aᠣᠮ', '\u188Aᠣᠮ'];
		expect(own).toEqual(scriptFace(DEFAULT_FACE));
		expect(set(foreign)).toEqual(zuram(foreign));
		expect(set(loan)).not.toEqual(zuram(loan));
		expect(set(nom)).not.toEqual(zuram(nom));
		expect(urga(loan)).toEqual(zuram(loan));
		expect(urga(nom)).not.toEqual(zuram(nom));
	});

	it('takes the hyphen from Zuram where the face has none', async () => {
		const { rare } = faces.script;
		const zuram = await setter(harfbuzz, { own: rare, rare });
		const urga = await setter(harfbuzz, { own: scriptFace('urga'), rare });
		const nom = toScript('nom');
		const line = urga(`${nom}\u1806${nom}`);
		expect(line.length).toBeCloseTo(2 * urga(nom).length + zuram('\u1806').length, 3);
		// The spine runs on from one face to the other.
		expect(line.parts.at(-1)?.y).toBeCloseTo(urga(nom).parts.at(-1)?.y ?? NaN, 3);
		expect(drawn('\u1806')).not.toEqual(zuram('\u1806').parts.map((part) => part.d));
	});
});

describe('a card', () => {
	const card = (cyrillic: string, bichig = toScript('nom'), note?: string) =>
		drawCard({ bichig, cyrillic, note }, faces, set);
	const inked = (svg: string) => svg.split(`<g fill="${PALETTE.ink}"`).length;

	it('can be drawn for the words of the dictionary, names and phrases too', () => {
		const dir = 'data/words';
		const every = 20;
		let words = 0;
		for (const file of readdirSync(dir))
			for (const line of readFileSync(`${dir}/${file}`, 'utf8').split('\n')) {
				if (!line || words++ % every > 0) continue;
				const word = JSON.parse(line) as { id: number; bichig: string; cyrillic: string[] };
				const svg = card(word.cyrillic[0], word.bichig.replaceAll('-', '\u1806'));
				if (svg.includes('NaN')) throw new Error(`entry ${word.id}: ${svg}`);
			}
		expect(words).toBeGreaterThan(50_000);
	});

	it('is in the site’s day colours', () => {
		const css = readFileSync('src/routes/layout.css', 'utf8');
		for (const [name, colour] of Object.entries(PALETTE))
			expect(new RegExp(`--color-${name}: (#[0-9a-f]{6});`).exec(css)?.[1], name).toBe(colour);
	});

	it('sets a long name in lines and a phrase in columns, when that lets it be larger', () => {
		expect(inked(card('улаан-хуучинсаг'))).toBe(inked(card('ном')) + 1);
		expect(inked(card('хуучинсагсан'))).toBe(inked(card('ном')));
		expect(inked(card('Монгол Улсын Ерөнхийлөгчийн Тамгын газар'))).toBe(inked(card('ном')) + 2);
		const size = (svg: string) => Number(/<g transform="matrix\(0 ([\d.]+)/.exec(svg)?.[1]);
		const phrase = `${toScript('yerüngkeilegči-yin')} ${toScript('tamaγ-a-yin')}`;
		expect(size(card('ном', phrase))).toBeGreaterThan(
			size(card('ном', phrase.replace(' ', '\u1806'))) * 1.2
		);
	});

	it('says under a proper name what it names', () => {
		expect(card('Бат', undefined, 'хүний нэр').split(`<g fill="${PALETTE.dim}"`)).toHaveLength(3);
		expect(card('бат').split(`<g fill="${PALETTE.dim}"`)).toHaveLength(2);
	});

	it('is refused when a letter is not in the faces', () => {
		expect(() => card('ном', 'क')).toThrow(/letter/);
		expect(() => card('क')).toThrow(/letter/);
	});

	it('is a PNG of 1200 x 630', async () => {
		const png = (await start(faces)).png({ bichig: toScript('nom'), cyrillic: 'ном' });
		expect(String.fromCharCode(...png.subarray(1, 4))).toBe('PNG');
		expect(size(png)).toEqual([WIDTH, HEIGHT]);
	});
});

describe('GET /og/w/[id].png', () => {
	let db: D1Database;
	let files: R2Bucket;
	let dispose: () => Promise<void>;
	beforeAll(async () => ({ db, files, dispose } = await freshDb()));
	afterAll(() => dispose());
	beforeEach(async () => {
		// Forgets the renderer and the faces kept for the isolate.
		vi.resetModules();
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		await clear(db);
		await seedReal(db, [3230, 4786]);
		const { objects } = await files.list();
		if (objects.length) await files.delete(objects.map((o) => o.key));
	});

	async function get(id: number, options: { files?: R2Bucket; start?: typeof start } = {}) {
		const { card } = await import('./serve.ts');
		const waiting: Promise<unknown>[] = [];
		const event = routeEvent({
			db,
			path: `/og/w/${id}.png`,
			files: options.files ?? files
		}) as unknown as { url: URL; platform: { ctx: unknown } };
		event.platform.ctx = { waitUntil: (p: Promise<unknown>) => waiting.push(p) };
		const response = await card(event as never, id, options.start ?? start);
		const body = new Uint8Array(await response.arrayBuffer());
		await Promise.all(waiting);
		return { response, body };
	}
	const keys = async () => (await files.list()).objects.map((o) => o.key);
	const isSiteCard = ({ response }: { response: Response }) => {
		expect(response.status).toBe(302);
		expect(response.headers.get('location')).toBe(CARD);
		expect(response.headers.get('cache-control')).toBe('public, max-age=300');
	};

	it('draws the card once and keeps it', async () => {
		const drawn = await get(3230);
		expect(drawn.response.status).toBe(200);
		expect(drawn.response.headers.get('content-type')).toBe('image/png');
		expect(drawn.response.headers.get('cache-control')).toBe('public, max-age=86400');
		expect(size(drawn.body)).toEqual([1200, 630]);
		expect(await keys()).toHaveLength(1);

		const never = vi.fn();
		const kept = await get(3230, { start: never });
		expect(kept.body).toEqual(drawn.body);
		expect(never).not.toHaveBeenCalled();
	});

	it('draws another when the spelling changes', async () => {
		const before = await get(3230);
		await db.prepare("UPDATE words SET doc = json_set(doc, '$.cyrillic[0]', 'эйм')").run();
		const after = await get(3230);
		expect(after.body).not.toEqual(before.body);
		expect(await keys()).toHaveLength(2);
	});

	it('gives the site’s card for a rejected spelling, and for no entry', async () => {
		isSiteCard(await get(4786));
		isSiteCard(await get(99_999_999));
		expect(await keys()).toEqual([]);
	});

	it('gives the site’s card when it cannot be drawn or looked for, and tries again', async () => {
		isSiteCard(await get(3230, { start: () => Promise.reject(new Error('no WebAssembly')) }));
		const broken = { get: () => Promise.reject(new Error('R2 is away')) } as unknown as R2Bucket;
		isSiteCard(await get(3230, { files: broken }));
		expect((await get(3230)).response.status).toBe(200);
	});

	it('gives the site’s card itself where the assets are bound', async () => {
		const { card } = await import('./serve.ts');
		const event = routeEvent({ db, path: '/og/w/4786.png', files });
		const fetch = (url: URL) => Promise.resolve(new Response(url.pathname));
		Object.assign(event.platform?.env ?? {}, { ASSETS: { fetch } });
		const response = await card(event, 4786, start);
		expect(response.status).toBe(200);
		expect(response.headers.get('content-type')).toBe('image/png');
		expect(await response.text()).toBe(CARD);
	});
});
