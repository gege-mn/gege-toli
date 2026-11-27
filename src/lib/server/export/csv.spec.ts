import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import type { Word } from '../../words';
import { CSV_COLUMNS, csvField, renderCsv } from './csv';

const word = (over: Partial<Word> = {}): Word => ({
	id: 1,
	lang: 'mn',
	bichig: toScript('aγula'),
	roman: 'aγula',
	cyrillic: ['уул'],
	kind: 'stem',
	status: 'unreviewed',
	...over
});

describe('renderCsv', () => {
	it('quotes only what needs it, doubling quotes', () => {
		expect(csvField('plain')).toBe('plain');
		expect(csvField('a,b')).toBe('"a,b"');
		expect(csvField('say "hi"')).toBe('"say ""hi"""');
		expect(csvField('two\nlines')).toBe('"two\nlines"');
		expect(csvField('cr\r')).toBe('"cr\r"');
		expect(csvField('')).toBe('');
	});

	it('writes a header and one CRLF-ended record per word, in file order', () => {
		const ruled = word({
			id: 5,
			bichig: toScript('aγula-yin'),
			roman: 'aγula-yin',
			cyrillic: ['уулын', 'уулийн'],
			kind: 'form',
			pos: 'noun',
			status: 'rejected',
			misspellings: [
				{ roman: 'aγulayin', bichig: toScript('aγulayin') },
				{ roman: 'aγuleyin', bichig: toScript('aγuleyin') }
			],
			unstableN: true,
			review: { by: 1, date: '2026-11-27', basis: 'reviewed' },
			replacedBy: 1
		});
		const text = renderCsv([ruled, word()]);
		const lines = text.split('\r\n');
		expect(lines).toHaveLength(4);
		expect(lines[3]).toBe('');
		expect(lines[0]).toBe(CSV_COLUMNS.join(','));
		expect(lines[1]).toBe(`1,mn,${toScript('aγula')},aγula,уул,stem,,unreviewed,,,,,,`);
		expect(lines[2]).toBe(
			[
				'5',
				'mn',
				toScript('aγula-yin'),
				'aγula-yin',
				'уулын; уулийн',
				'form',
				'noun',
				'rejected',
				`${toScript('aγulayin')}; ${toScript('aγuleyin')}`,
				'true',
				'1',
				'2026-11-27',
				'reviewed',
				'1'
			].join(',')
		);
	});

	it('keeps invisible characters as characters', () => {
		const text = renderCsv([word({ bichig: toScript('aγula-yin'), roman: 'aγula-yin' })]);
		expect(text).toContain('\u180E');
		expect(text).not.toContain('\\u');
	});
});
