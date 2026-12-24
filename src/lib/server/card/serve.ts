// `GET /og/w/<id>.png`: the share card of one entry.
//
// Drawn the first time it is asked for and kept in R2 under a hash of what is
// drawn, so a changed spelling, a new face or a new look is another picture
// and nothing is emptied by hand. Whatever has no card of its own, or cannot be
// drawn just now, gets the site's card for a few minutes.

import { CARD } from '#lib/ui/card.ts';
import { nameText } from '#lib/ui/format.ts';
import { getEntry } from '../entries.ts';
import { bindings, later } from '../platform.ts';
import type { CardWord } from './draw.ts';
import type { Faces } from './faces.ts';
import type { Renderer } from './render.ts';

/** Raise when draw.ts draws differently, so that kept cards are drawn again. */
const LOOK = 2;
const DAY = 86_400;
const BRIEFLY = 300;

interface CardEvent {
	url: URL;
	platform?: Readonly<App.Platform>;
}

type Start = (faces: Faces) => Promise<Renderer>;

const inWorker: Start = async (faces) => (await import('./worker.ts')).start(faces);

// Once per isolate each; forgotten when it fails, so the next request tries again.
let faces: Promise<Faces> | undefined;
let renderer: Promise<Renderer> | undefined;

function loadFaces(): Promise<Faces> {
	faces ??= import('./faces.generated.json').then((file) => file.default);
	faces.catch(() => (faces = undefined));
	return faces;
}

function loadRenderer(start: Start, set: Faces): Promise<Renderer> {
	renderer ??= start(set);
	renderer.catch(() => (renderer = undefined));
	return renderer;
}

async function digest(text: string): Promise<string> {
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(hash, 0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

const png = (body: BodyInit, seconds: number) =>
	new Response(body, {
		headers: { 'content-type': 'image/png', 'cache-control': `public, max-age=${seconds}` }
	});

async function siteCard(event: CardEvent): Promise<Response> {
	try {
		const kept = await bindings(event).ASSETS.fetch(new URL(CARD, event.url));
		if (kept.ok && kept.body) return png(kept.body, BRIEFLY);
	} catch {
		// No assets binding: in tests, or the dev server's.
	}
	return new Response(null, {
		status: 302,
		headers: { location: CARD, 'cache-control': `public, max-age=${BRIEFLY}` }
	});
}

export async function card(
	event: CardEvent,
	id: number,
	start: Start = inWorker
): Promise<Response> {
	try {
		const { DB, FILES } = bindings(event);
		const word = (await getEntry(DB, id))?.word;
		// A spelling rejected as wrong is not shown about as a word.
		if (!word || word.status === 'rejected') return await siteCard(event);

		const drawn: CardWord = {
			bichig: word.bichig,
			cyrillic: word.cyrillic[0],
			note: word.names && nameText(word.names[0], 'mn-MN')
		};
		const set = await loadFaces();
		const key = `cards/${LOOK}/${await digest(JSON.stringify([set.version, drawn]))}.png`;
		const kept = await FILES.get(key);
		if (kept) return png(kept.body, DAY);

		const bytes = (await loadRenderer(start, set)).png(drawn) as Uint8Array<ArrayBuffer>;
		later(
			event,
			FILES.put(key, bytes, { httpMetadata: { contentType: 'image/png' } }).catch(() => undefined)
		);
		return png(bytes, DAY);
	} catch (error) {
		console.error(`card ${id}:`, error);
		return siteCard(event);
	}
}
