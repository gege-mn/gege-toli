import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Word } from '../../words.ts';
import { freshDb } from '../test/db.ts';
import { madeUp, putWords } from '../test/words.ts';
import { confirmEntry } from './index.ts';
import { as, at, chainOk, ED, EVE, reset } from './test/fixtures.ts';
import {
	checkedToday,
	lastConfirmed,
	uncheckedFrom,
	uncheckedSet,
	type UncheckedSet
} from './unchecked.ts';

const person = (id: number, roman: string, bearers?: number, over: Partial<Word> = {}) =>
	madeUp(id, roman, { cyrillic: ['Бат'], names: ['person'], bearers, ...over });
const checked = {
	status: 'checked',
	reviews: [{ by: 1, date: '2026-11-28', basis: 'reviewed' }]
} satisfies Partial<Word>;

/** Words in no order of theirs (the script's is a, e, n, m), two of them spelled alike. */
const WORDS: Word[] = [
	madeUp(1, 'mal'),
	madeUp(2, 'aqa'),
	madeUp(3, 'nom'),
	madeUp(4, 'eke'),
	madeUp(5, 'aqa', { cyrillic: ['ах'] }),
	// Seen to, may be several words, and turned down: none of them waits here.
	madeUp(6, 'aru', checked),
	madeUp(7, 'ang', { cyrillic: ['ан', 'анг'] }),
	madeUp(8, 'arad', { ...checked, status: 'rejected' }),
	person(20, 'bolud', 900),
	person(21, 'batu', 300),
	person(22, 'dorji', 300),
	person(23, 'bayar', 1),
	person(24, 'saran', 1),
	person(25, 'naran', 1),
	person(26, 'nom', undefined),
	person(27, 'sürüng', 5000, checked),
	madeUp(40, 'selengge', { cyrillic: ['Сэлэнгэ', 'Сэлэнгийн'], names: ['aimag', 'river'] }),
	madeUp(41, 'orqun', { cyrillic: ['Орхон'], names: ['river'] }),
	madeUp(42, 'mongγul', { cyrillic: ['монгол'], names: ['nation'] }),
	madeUp(43, 'yamun', { cyrillic: ['Сангийн яам'], names: ['body'], ...checked }),
	madeUp(44, 'borjigin', { cyrillic: ['Боржигин'], names: ['clan'] })
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	await putWords(db, WORDS);
});

const ids = async (from: number | null, set?: UncheckedSet, limit = 30) =>
	(await uncheckedFrom(db, { from, set }, limit)).words.map((word) => word.id);

/** The whole of a set, read a few at a time from the last one read, and back again. */
async function walked(set: UncheckedSet) {
	const on: number[] = [];
	let page = await uncheckedFrom(db, { from: null, set }, 2);
	while (page.words.length > 0) {
		on.push(page.words[0].id);
		if (page.words.length < 2) break;
		page = await uncheckedFrom(db, { from: page.words[1].id }, 2);
	}
	const back: number[] = [];
	for (let id: number | null = on.at(-1) ?? null; id !== null;) {
		back.push(id);
		id = (await uncheckedFrom(db, { from: id }, 1)).back;
	}
	return { on, back: back.reverse() };
}

describe('the entries nobody has checked', () => {
	it('are words along the shelf, names by how many bear them, and the others by number', async () => {
		// The name of a nation is a word of the language too, and stands among the words.
		expect(await ids(null)).toEqual([2, 5, 4, 3, 1, 42]);
		expect(await ids(null, 'people')).toEqual([20, 21, 22, 23, 24, 25, 26]);
		expect(await ids(null, 'names')).toEqual([40, 41, 44]);
	});

	it('are read one after another and back, those that are alike too', async () => {
		for (const set of ['words', 'people', 'names'] as const) {
			const all = await ids(null, set);
			expect(await walked(set)).toEqual({ on: all, back: all });
		}
	});

	it('go on from one of them in the set it is of, whatever was asked for', async () => {
		const from = await uncheckedFrom(db, { from: 22, set: 'words' }, 3);
		expect(from).toMatchObject({ set: 'people', back: 21 });
		expect(from.words.map((word) => word.id)).toEqual([22, 23, 24]);
		expect(from.words[0]).toEqual({ id: 22, bichig: WORDS[10].bichig, cyrillic: ['Бат'] });
		expect(await uncheckedFrom(db, { from: 40 }, 1)).toMatchObject({ set: 'names', back: null });
	});

	it('go on from the place of one that is seen to', async () => {
		// 6 is checked and stands after both of 2 and 5, 27 is borne by the most.
		expect(await uncheckedFrom(db, { from: 6 }, 1)).toMatchObject({ words: [{ id: 4 }], back: 5 });
		expect(await uncheckedFrom(db, { from: 27 }, 1)).toMatchObject({
			set: 'people',
			words: [{ id: 20 }],
			back: null
		});
		await confirmEntry(db, as(ED), 42, { version: 1 });
		expect(await uncheckedFrom(db, { from: 42 }, 5)).toMatchObject({ words: [], back: 1 });
	});

	it('start at the beginning when the entry is none', async () => {
		expect(await uncheckedFrom(db, { from: 999, set: 'people' }, 1)).toMatchObject({
			set: 'people',
			words: [{ id: 20 }],
			back: null
		});
	});

	it('are of a set that has a name', () => {
		expect(['words', 'people', 'names', 'places', '', null].map(uncheckedSet)).toEqual([
			'words',
			'people',
			'names',
			null,
			null,
			null
		]);
	});
});

describe('what an editor has checked', () => {
	it('is gone on from at the last one, whoever else has confirmed since', async () => {
		expect(await lastConfirmed(db, ED)).toBeNull();
		await confirmEntry(db, as(ED), 4, { version: 1 });
		await confirmEntry(db, as(ED), 20, { version: 1 });
		await confirmEntry(db, as(EVE), 3, { version: 1 });
		expect(await lastConfirmed(db, ED)).toBe(20);
		expect(await lastConfirmed(db, EVE)).toBe(3);
		await chainOk(db);
	});

	it('is counted by Ulaanbaatar’s day', async () => {
		const evening = at('2026-12-01T15:30:00.000Z');
		const night = at('2026-12-01T16:30:00.000Z');
		await confirmEntry(db, as(ED), 4, { version: 1 }, evening);
		await confirmEntry(db, as(ED), 3, { version: 1 }, night);
		await confirmEntry(db, as(ED), 1, { version: 1 }, night);
		await confirmEntry(db, as(EVE), 2, { version: 1 }, night);
		expect(await checkedToday(db, ED, evening)).toBe(1);
		expect(await checkedToday(db, ED, night)).toBe(2);
		expect(await checkedToday(db, EVE, night)).toBe(1);
		expect(await checkedToday(db, ED, at('2026-12-05T00:00:00.000Z'))).toBe(0);
	});
});
