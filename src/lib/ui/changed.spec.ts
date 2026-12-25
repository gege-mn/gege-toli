import { describe, expect, it } from 'vitest';
import { diffWords } from '#lib/diff.ts';
import { m } from '#lib/paraglide/messages.js';
import type { Word } from '#lib/words.ts';
import { changeLines, stateLines } from './changed.ts';

const word: Word = {
	id: 1,
	lang: 'mn',
	bichig: 'ᠭᠡᠷ',
	roman: 'ger',
	cyrillic: ['гэр', 'гэрэл'],
	kind: 'stem',
	status: 'unchecked'
};
const BY = { id: 1, at: '2026-12-24T05:00:00.000Z' };
const checked = (by: number, date: string) => ({ by, date, basis: 'reviewed' as const });

const linesOf = (after: Partial<Word>, before = word) =>
	changeLines(diffWords(before, { ...before, ...after }), BY).map((l) => [l.label, l.was, l.now]);

describe('changeLines', () => {
	it('says what came into a list and what went apart, and a new order as one change', () => {
		expect(linesOf({ cyrillic: ['гэр', 'гэрт'] })).toEqual([
			[m.history_cyrillicAdded, [], ['гэрт']],
			[m.history_cyrillicRemoved, ['гэрэл'], []]
		]);
		expect(linesOf({ cyrillic: ['гэрэл', 'гэр'] })).toEqual([
			[m.history_cyrillicChanged, ['гэр', 'гэрэл'], ['гэрэл', 'гэр']]
		]);
	});

	it('leaves out the check that came with a change, but not one of its own', () => {
		const own = checked(1, '2026-12-24');
		expect(linesOf({ status: 'checked', reviews: [own] })).toEqual([
			[m.ed_fieldStatus, ['unchecked'], ['checked']]
		]);
		expect(linesOf({ reviews: [own] })).toEqual([[m.history_checked, [], []]]);
	});

	it("says whose a check is when it is another's or of another day, and when one was taken away", () => {
		for (const review of [checked(2, '2026-12-24'), checked(1, '2026-12-20')])
			expect(linesOf({ status: 'checked', reviews: [review] })).toContainEqual([
				m.history_reviewed,
				[],
				[review]
			]);
		const review = checked(2, '2026-12-20');
		expect(linesOf({ reviews: undefined }, { ...word, reviews: [review] })).toEqual([
			[m.history_reviewRemoved, [], [review]]
		]);
	});

	it('answers yes or no for what an entry only has or has not', () => {
		expect(linesOf({ unstableN: true })[0].slice(1)).toEqual([[], [true]]);
		expect(linesOf({ unstableN: undefined }, { ...word, unstableN: true })[0].slice(1)).toEqual([
			[],
			[false]
		]);
	});
});

describe('stateLines', () => {
	it('gives every field an entry has, its language aside', () => {
		const state = stateLines(diffWords(null, { ...word, reviews: [checked(2, '2026-12-20')] }));
		expect(state.map((line) => line.field)).toEqual([
			'bichig',
			'cyrillic',
			'kind',
			'status',
			'reviews'
		]);
		expect(state.every((line) => line.was.length === 0 && line.now.length > 0)).toBe(true);
	});
});
