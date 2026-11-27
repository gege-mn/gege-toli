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
	kind: 'stem',
	status: 'unreviewed',
	...over
});
const review = { by: 1, date: '2026-11-27', basis: 'reviewed' } as const;
const miss = (roman: string) => ({ roman, bichig: toScript(roman) });

describe('diffWords', () => {
	it('gives every field of a first state as new, in the entry’s order', () => {
		const changes = diffWords(
			null,
			word({ status: 'ruled', review, misspellings: [miss('iimü')] })
		);
		expect(changes.map((c) => c.field)).toEqual([
			'bichig',
			'lang',
			'cyrillic',
			'kind',
			'status',
			'misspellings',
			'review'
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
		expect(diffWords(word({ review }), word({ review: { ...review } }))).toEqual([]);
	});

	it('names each changed field, from and to', () => {
		const before = word({ misspellings: [miss('eyimü')] });
		const after = word({
			status: 'ruled',
			review,
			pos: 'pronoun',
			misspellings: [miss('eyimü'), miss('iimü')]
		});
		expect(diffWords(before, after)).toEqual([
			{ field: 'pos', from: undefined, to: 'pronoun' },
			{ field: 'status', from: 'unreviewed', to: 'ruled' },
			{ field: 'misspellings', added: [miss('iimü')], removed: [] },
			{ field: 'review', from: undefined, to: review }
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

	it('shows a rejection with what replaced it, and a flag taken away', () => {
		const before = word({ unstableN: true });
		const after = word({ status: 'rejected', review, replacedBy: 46541 });
		expect(diffWords(before, after)).toEqual([
			{ field: 'status', from: 'unreviewed', to: 'rejected' },
			{ field: 'unstableN', from: true, to: undefined },
			{ field: 'review', from: undefined, to: review },
			{ field: 'replacedBy', from: undefined, to: 46541 }
		]);
	});
});
