import { describe, expect, it } from 'vitest';
import { formatClock, formatCount, formatDay, formatMoment } from './numbers.ts';

describe('numbers', () => {
	it('groups counts by commas in every language', () => {
		expect(formatCount(53643)).toBe('53,643');
		expect(formatCount(7.9)).toBe('7');
	});

	it('writes an English day short, as titem does', () => {
		expect(formatDay('2026-11-27', 'en')).toBe('Nov 27, 2026');
		expect(formatDay('2026-12-01', 'en')).toBe('Dec 1, 2026');
		expect(formatDay('2026-11-27T23:30:00.000Z', 'en')).toBe('Nov 27, 2026');
	});

	it('writes a Mongolian day with dots, the same on the bichig site', () => {
		expect(formatDay('2026-11-27', 'mn-MN')).toBe('2026.11.27');
		expect(formatDay('2026-11-27', 'mn-Mong')).toBe('2026.11.27');
	});

	it('leaves what is not a day as it is', () => {
		expect(formatDay('soon', 'en')).toBe('soon');
	});

	it('gives a moment its time in Ulaanbaatar, and its day there', () => {
		expect(formatMoment('2026-11-27T09:05:00.000Z', 'en')).toBe('Nov 27, 2026, 17:05');
		expect(formatMoment('2026-11-27T17:30:00.000Z', 'mn-MN')).toBe('2026.11.28 01:30');
		expect(formatMoment('2026-11-27', 'en')).toBe('Nov 27, 2026');
		expect(formatClock('2026-11-27T09:05:00.000Z')).toBe('17:05');
	});
});
