import { describe, expect, it } from 'vitest';
import { mongolianDigits } from '#lib/shell/text.ts';
import { formatDate, formatNumber, numberLabel, roleLabel, statusLabel } from './format';

describe('numbers and dates', () => {
	it('are in Mongolian digits on the bichig site, grouped by a no-break space', () => {
		expect(formatNumber(53643, 'mn-Mong')).toBe('᠕᠓ ᠖᠔᠓');
		expect(formatNumber(7, 'mn-Mong')).toBe('᠗');
		expect(formatDate('2026-11-28T10:00:00.000Z', 'mn-Mong')).toBe(
			mongolianDigits('2026\u00B711\u00B728')
		);
	});

	it('follow the language elsewhere', () => {
		expect(formatNumber(53643, 'en')).toBe('53,643');
		expect(formatNumber(53643, 'mn-MN')).toMatch(/^53.643$/);
		expect(formatDate('2026-11-28T23:30:00.000Z', 'en')).toBe('28 November 2026');
		expect(formatDate('2026-11-28T00:10:00.000Z', 'mn-MN')).toContain('2026');
		expect(formatDate('2026-11-28T00:10:00.000Z', 'mn-MN')).toContain('28');
	});

	it('leave what is not a date as it is', () => {
		expect(formatDate('soon', 'en')).toBe('soon');
	});
});

describe('names', () => {
	it('write a number after № in the page digits, ungrouped', () => {
		expect(numberLabel(45279, 'en')).toBe('№ 45279');
		expect(numberLabel(45279, 'mn-MN')).toBe('№ 45279');
		expect(numberLabel(45279, 'mn-Mong')).toBe(`№ ${mongolianDigits('45279')}`);
	});

	it('take roles and statuses from the glossary, in the script on the bichig site', () => {
		expect(roleLabel('owner', 'en')).toBe('Owner');
		expect(roleLabel('owner', 'mn-MN')).toBe('Эрхлэгч');
		expect(statusLabel('ruled', 'mn-MN')).toBe('Шийдсэн');
		expect(statusLabel('rejected', 'mn-Mong')).toMatchObject({ twin: 'Хүчингүй' });
	});
});
