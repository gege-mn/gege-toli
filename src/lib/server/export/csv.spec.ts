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
		expect(lines[1]).toBe(`1,mn,${toScript('aγula')},aγula,уул,,,stem,,,,,,,unreviewed,,,,,,,`);
		expect(lines[2]).toBe(
			[
				'5',
				'mn',
				toScript('aγula-yin'),
				'aγula-yin',
				'уулын; уулийн',
				'',
				'',
				'form',
				'noun',
				'',
				'',
				'',
				'',
				'',
				'rejected',
				`${toScript('aγulayin')}; ${toScript('aγuleyin')}`,
				'true',
				'',
				'1',
				'2026-11-27',
				'reviewed',
				'1'
			].join(',')
		);
	});

	it('writes what a name says of itself, its lists joined', () => {
		const cells = (w: Word) => {
			const [header, row] = renderCsv([w]).split('\r\n');
			const values = row.match(/("(?:[^"]|"")*"|[^",]*)(?:,|$)/g)!.map((v) => v.replace(/,$/, ''));
			return Object.fromEntries(
				header.split(',').flatMap((name, i) => (values[i] ? [[name, values[i]]] : []))
			);
		};
		expect(
			cells(
				word({
					cyrillic: ['Орхон', 'Наран, Саран'],
					short: ['ОА', 'О.'],
					en: 'Orkhon, a river',
					names: ['aimag', 'river'],
					within: [100_001, 100_007],
					variantOf: 100_009
				})
			)
		).toMatchObject({
			cyrillic: '"Орхон; Наран, Саран"',
			short: 'ОА; О.',
			en: '"Orkhon, a river"',
			names: 'aimag; river',
			within: '100001; 100007',
			variantOf: '100009'
		});
		expect(cells(word({ names: ['country'], code: 'MN' }))).toMatchObject({ code: 'MN' });
		expect(cells(word({ names: ['person'], origin: ['bo', 'sa'], bearers: 93 }))).toMatchObject({
			names: 'person',
			origin: 'bo; sa',
			bearers: '93'
		});
	});

	it('keeps invisible characters as characters', () => {
		const text = renderCsv([word({ bichig: toScript('aγula-yin'), roman: 'aγula-yin' })]);
		expect(text).toContain('\u180E');
		expect(text).not.toContain('\\u');
	});
});
