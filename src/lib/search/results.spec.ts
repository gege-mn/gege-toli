import { expect, test } from 'vitest';
import type { Hit, HitMatch } from '../server/search';
import { sortHits } from './results';

const hit = (id: number, match: Partial<HitMatch>, over: Partial<Hit> = {}): Hit => ({
	id,
	bichig: `b${id}`,
	roman: `r${id}`,
	cyrillic: ['гэр'],
	kind: 'word',
	status: 'unchecked',
	match: {
		kind: 'headword',
		stage: 'exact',
		folded: false,
		field: 'cyrillic',
		text: 'гэр',
		...match
	},
	...over
});
const ids = (hits: Hit[]) => hits.map((h) => h.id);

test('what is written as asked stands apart from what only resembles it', () => {
	const sorted = sortHits([
		hit(1, {}),
		hit(2, { kind: 'bichig' }),
		hit(3, { kind: 'misspelling' }),
		hit(4, { kind: 'loose' }),
		hit(5, { kind: 'roman', folded: true }),
		hit(6, { stage: 'prefix' }),
		hit(7, { kind: 'substring', stage: 'substring' }),
		hit(8, {}, { status: 'rejected', replacedBy: 1 }),
		hit(9, { kind: 'misspelling' }, { status: 'rejected' })
	]);
	expect(ids(sorted.exact)).toEqual([1, 2]);
	expect(ids(sorted.meant)).toEqual([3]);
	expect(ids(sorted.others)).toEqual([4, 5, 6, 7]);
	expect(ids(sorted.rejected)).toEqual([8, 9]);
});

test('a query that names many keeps the first few large', () => {
	const sorted = sortHits(Array.from({ length: 9 }, (_, i) => hit(i + 1, {})));
	expect(ids(sorted.exact)).toEqual([1, 2, 3, 4, 5, 6]);
	expect(ids(sorted.others)).toEqual([7, 8, 9]);
});
