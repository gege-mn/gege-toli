import { describe, expect, it } from 'vitest';
import type { Hit, HitMatch } from '../server/search';
import { groupHits } from './results';

const hit = (id: number, kind: HitMatch['kind'], over: Partial<Hit> = {}, text = 'гэр'): Hit => ({
	id,
	bichig: `b${id}`,
	roman: `r${id}`,
	cyrillic: [text],
	status: 'unreviewed',
	match: {
		kind,
		stage: 'exact',
		folded: false,
		field: kind === 'bichig' ? 'bichig' : 'cyrillic',
		text
	},
	...over
});

describe('groupHits', () => {
	it('puts a misspelling first, then each kind of match in order, rejected last', () => {
		const g = groupHits([
			hit(1, 'headword'),
			hit(9, 'headword', { status: 'rejected', replacedBy: 1 }),
			hit(2, 'misspelling'),
			hit(3, 'substring', {}, 'гэрэл'),
			hit(4, 'loose', {}, 'гер'),
			hit(5, 'spelling', {}, 'гэрр'),
			hit(6, 'misspelling', { status: 'rejected' })
		]);
		expect(g.didYouMean.map((h) => h.id)).toEqual([2]);
		expect(g.groups.map((x) => x.kind)).toEqual(['headword', 'spelling', 'loose', 'substring']);
		expect(g.rejected.map((h) => h.id)).toEqual([9, 6]);
	});

	it('stands entries of one spelling side by side, in the order they came', () => {
		const g = groupHits([
			hit(31913, 'headword', {}, 'сая'),
			hit(1, 'headword', {}, 'саяхан'),
			hit(31916, 'headword', {}, 'Сая')
		]);
		expect(g.groups[0].rows.map((r) => r.map((h) => h.id))).toEqual([[31913, 31916], [1]]);
		const bichig = groupHits([
			hit(1, 'bichig', { bichig: 'x' }, 'а'),
			hit(2, 'bichig', { bichig: 'x' }, 'б')
		]);
		expect(bichig.groups[0].rows).toHaveLength(1);
	});

	it('gives empty parts for no hits', () => {
		expect(groupHits([])).toEqual({ didYouMean: [], groups: [], rejected: [] });
	});
});
