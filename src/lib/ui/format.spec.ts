import { describe, expect, it } from 'vitest';
import { formatDate, formatNumber, roleLabel, statusLabel } from './format';

describe('numbers and dates', () => {
	it('are Latin digits in every language, grouped by commas as titem groups them', () => {
		expect(formatNumber(53643)).toBe('53,643');
		expect(formatNumber(7)).toBe('7');
		expect(formatNumber(1234567)).toBe('1,234,567');
	});

	it('write a day one way in Mongolian, 2026.11.28, and one way in English', () => {
		for (const locale of ['mn-Mong', 'mn-MN'] as const) {
			expect(formatDate('2026-11-28T10:00:00.000Z', locale)).toBe('2026.11.28');
			expect(formatDate('2026-11-28', locale)).toBe('2026.11.28');
		}
		expect(formatDate('2026-11-28T23:30:00.000Z', 'en')).toBe('28 November 2026');
	});

	it('leave what is not a date as it is', () => {
		expect(formatDate('soon', 'en')).toBe('soon');
	});
});

describe('names', () => {
	it('take roles and statuses from the glossary, in the script on the bichig site', () => {
		expect(roleLabel('owner', 'en')).toBe('Owner');
		expect(roleLabel('owner', 'mn-MN')).toBe('Эрхлэгч');
		expect(statusLabel('ruled', 'mn-MN')).toBe('Шийдсэн');
		expect(statusLabel('rejected', 'mn-Mong')).toMatchObject({ twin: 'Хүчингүй' });
	});
});
