import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { diffWords } from './diff.ts';
import type { Word } from './words.ts';

const word = (over: Partial<Word> = {}): Word => ({
	id: 3230,
	lang: 'mn',
	bichig: toScript('eimü'),
	roman: 'eimü',
	cyrillic: ['ийм'],
	kind: over.names ? 'name' : 'word',
	status: 'unchecked',
	...over
});
const review = { by: 1, date: '2026-11-27', basis: 'reviewed' } as const;
const second = { by: 2, date: '2026-12-01', basis: 'reviewed' } as const;
const miss = (roman: string) => ({ roman, bichig: toScript(roman) });

describe('diffWords', () => {
	it('gives every field of a first state as new, in the entry’s order', () => {
		const changes = diffWords(
			null,
			word({ status: 'checked', reviews: [review], misspellings: [miss('iimü')] })
		);
		expect(changes.map((c) => c.field)).toEqual([
			'bichig',
			'lang',
			'cyrillic',
			'kind',
			'status',
			'misspellings',
			'reviews'
		]);
		expect(changes[0]).toEqual({
			field: 'bichig',
			from: undefined,
			to: { bichig: toScript('eimü'), roman: 'eimü' }
		});
		expect(changes[2]).toEqual({
			field: 'cyrillic',
			from: [],
			to: ['ийм'],
			added: ['ийм'],
			removed: []
		});
	});

	it('finds nothing between two equal states', () => {
		expect(diffWords(word({ reviews: [review] }), word({ reviews: [{ ...review }] }))).toEqual([]);
	});

	it('names each changed field, from and to', () => {
		const before = word({ misspellings: [miss('eyimü')] });
		const after = word({
			status: 'checked',
			reviews: [review],
			pos: ['pronoun'],
			misspellings: [miss('eyimü'), miss('iimü')]
		});
		expect(diffWords(before, after)).toEqual([
			{ field: 'pos', from: [], to: ['pronoun'], added: ['pronoun'], removed: [] },
			{ field: 'status', from: 'unchecked', to: 'checked' },
			{ field: 'misspellings', added: [miss('iimü')], removed: [] },
			{ field: 'reviews', from: [], to: [review], added: [review], removed: [] }
		]);
	});

	it('says who confirmed it since, and whose word was taken away', () => {
		const one = word({ status: 'checked', reviews: [review] });
		const two = word({ status: 'checked', reviews: [review, second] });
		expect(diffWords(one, two)).toEqual([
			{
				field: 'reviews',
				from: [review],
				to: [review, second],
				added: [second],
				removed: []
			}
		]);
		expect(diffWords(two, word())).toEqual([
			{ field: 'status', from: 'checked', to: 'unchecked' },
			{
				field: 'reviews',
				from: [review, second],
				to: [],
				added: [],
				removed: [review, second]
			}
		]);
	});

	it('compares the spelling in script: another romanization of the same script is not a new spelling', () => {
		const g = word({ bichig: toScript('ger'), roman: 'ger' });
		const γ = word({ bichig: toScript('γer'), roman: 'γer' });
		expect(toScript('ger')).toBe(toScript('γer'));
		expect(diffWords(g, γ)).toEqual([{ field: 'roman', from: 'ger', to: 'γer' }]);
		const other = diffWords(g, word({ bichig: toScript('gar'), roman: 'gar' }));
		expect(other).toEqual([
			{
				field: 'bichig',
				from: { bichig: toScript('ger'), roman: 'ger' },
				to: { bichig: toScript('gar'), roman: 'gar' }
			}
		]);
	});

	it('tells misspellings apart by their script, not their romanization', () => {
		const before = word({ misspellings: [{ roman: 'ger', bichig: toScript('ger') }] });
		const after = word({ misspellings: [{ roman: 'γer', bichig: toScript('γer') }] });
		expect(diffWords(before, after)).toEqual([]);
	});

	it('shows the Cyrillic added, removed and reordered', () => {
		const before = word({ cyrillic: ['чамайг', 'чамай'] });
		expect(diffWords(before, word({ cyrillic: ['чамай', 'чамайг'] }))).toEqual([
			{
				field: 'cyrillic',
				from: ['чамайг', 'чамай'],
				to: ['чамай', 'чамайг'],
				added: [],
				removed: []
			}
		]);
		expect(diffWords(before, word({ cyrillic: ['чамайг'] }))[0]).toMatchObject({
			added: [],
			removed: ['чамай']
		});
	});

	it('shows what a name says of itself, its lists with what came and went', () => {
		const before = word({
			cyrillic: ['Орхон'],
			names: ['aimag', 'river'],
			within: { river: [100_001] }
		});
		const after = word({
			cyrillic: ['Орхон'],
			short: ['ОА'],
			en: 'Orkhon',
			names: ['aimag', 'soum'],
			within: { soum: [100_001, 100_007] },
			variantOf: 100_009
		});
		expect(diffWords(before, after)).toEqual([
			{ field: 'short', from: [], to: ['ОА'], added: ['ОА'], removed: [] },
			{ field: 'en', from: undefined, to: 'Orkhon' },
			{
				field: 'names',
				from: ['aimag', 'river'],
				to: ['aimag', 'soum'],
				added: ['soum'],
				removed: ['river']
			},
			{
				field: 'within',
				from: [{ name: 'river', place: 100_001 }],
				to: [
					{ name: 'soum', place: 100_001 },
					{ name: 'soum', place: 100_007 }
				],
				added: [
					{ name: 'soum', place: 100_001 },
					{ name: 'soum', place: 100_007 }
				],
				removed: [{ name: 'river', place: 100_001 }]
			},
			{ field: 'variantOf', from: undefined, to: 100_009 }
		]);

		const person = word({ cyrillic: ['Дорж'], names: ['person'], origin: ['bo'], bearers: 93 });
		expect(diffWords(person, { ...person, origin: ['bo', 'sa'], bearers: 94 })).toEqual([
			{ field: 'origin', from: ['bo'], to: ['bo', 'sa'], added: ['sa'], removed: [] },
			{ field: 'bearers', from: 93, to: 94 }
		]);
		expect(diffWords(null, word({ names: ['country'], code: 'MN' }))).toContainEqual({
			field: 'code',
			from: undefined,
			to: 'MN'
		});
	});

	it('shows a rejection with what replaced it, and a flag taken away', () => {
		const before = word({ unstableN: true });
		const after = word({ status: 'rejected', reviews: [review], replacedBy: 46541 });
		expect(diffWords(before, after)).toEqual([
			{ field: 'status', from: 'unchecked', to: 'rejected' },
			{ field: 'unstableN', from: true, to: undefined },
			{ field: 'reviews', from: [], to: [review], added: [review], removed: [] },
			{ field: 'replacedBy', from: undefined, to: 46541 }
		]);
	});
});
