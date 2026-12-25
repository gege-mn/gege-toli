import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { insertRows } from '#lib/server/db.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { dataOf, answer, routeEvent } from '#lib/server/test/route.ts';
import { madeUp, putDefinitions, putWords } from '#lib/server/test/words.ts';
import type { Shelf } from '#lib/shelf.ts';
import type { Definition } from '#lib/definitions.ts';
import type { Word } from '#lib/words.ts';
import { load } from './+page.server.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
});
afterAll(() => dispose());

interface Home {
	today: { word: Word; definitions: Definition[]; shelf: Shelf } | null;
	sets: Record<string, number>;
	parts: Record<string, number>;
}
const open = async (at: string) => {
	vi.useFakeTimers({ now: new Date(at), toFake: ['Date'] });
	try {
		const a = await answer(() => load(routeEvent({ db, path: '/' }) as never));
		return dataOf<Home>(a);
	} finally {
		vi.useRealTimers();
	}
};

it('has no word of the day before there are words for it', async () => {
	expect((await open('2026-12-24T00:00:00Z')).today).toBeNull();
});

it('gives the word of the Ulaanbaatar day, defined and on its shelf, and counts each part', async () => {
	const words = ['aγula', 'dalai', 'ger', 'nara'].map((roman, i) => madeUp(i + 1, roman));
	await putWords(db, [...words, madeUp(9, 'nara', { cyrillic: ['Нар'], names: ['person'] })]);
	await putDefinitions(
		db,
		words.map((w) => ({
			n: w.id,
			cyrillic: w.cyrillic,
			words: [w.id],
			senses: [{ text: w.roman }]
		}))
	);
	await db.batch(
		insertRows(
			db,
			'day_words',
			['n', 'word_id'],
			words.map((w, i) => [i, w.id])
		)
	);
	const first = await open('2026-12-24T01:00:00Z');
	const { word, definitions, shelf } = first.today!;
	expect(definitions).toMatchObject([{ n: word.id, senses: [{ text: word.roman }] }]);
	expect(shelf.words[shelf.at].id).toBe(word.id);
	expect(shelf.words).toHaveLength(4);
	expect(first.sets).toEqual({ words: 4, people: 1, places: 0, bodies: 0, others: 0 });
	expect(first.parts).toMatchObject({ names: 1, pair: 0, abbreviations: 0 });
	// 23:59 and 00:00 in Ulaanbaatar.
	expect((await open('2026-12-24T15:59:00Z')).today?.word.id).toBe(word.id);
	expect((await open('2026-12-24T16:00:00Z')).today?.word.id).not.toBe(word.id);
});
