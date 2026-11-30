import { describe, expect, it } from 'vitest';
import { dayOf, partsOf } from './day.ts';

describe('days', () => {
	it('are Ulaanbaatar’s either side of its midnight, 16:00 in UTC', () => {
		expect(dayOf('2026-11-29T15:59:59.999Z')).toBe('2026-11-29');
		expect(dayOf('2026-11-29T16:00:00.000Z')).toBe('2026-11-30');
		expect(dayOf('2026-11-29T23:10:00.000Z')).toBe('2026-11-30');
		expect(dayOf('2026-11-30T00:00:00.000Z')).toBe('2026-11-30');
		expect(dayOf(new Date('2026-12-31T16:00:00.000Z'))).toBe('2027-01-01');
		expect(partsOf('2026-11-29T16:00:00.000Z')).toEqual({ day: '2026-11-30', time: '00:00' });
	});

	it('are left as they are when they are days already', () => {
		expect(dayOf('2026-11-29')).toBe('2026-11-29');
	});
});
