import { describe, expect, it } from 'vitest';
import { numberQuery, pageParam, positive } from './params.ts';

describe('numbers from an address or a form', () => {
	it('are whole numbers from 1, written one way only', () => {
		expect(positive('12')).toBe(12);
		expect(positive('1234567890')).toBe(1234567890);
		for (const bad of ['0', '007', ' 3 ', '-1', '+1', '1.5', '1e3', 'x', '', undefined, null, 12]) {
			expect(positive(bad)).toBeNull();
		}
	});

	it('read a page number as 1 when none is given', () => {
		const url = (q: string) => new URL(`https://toli.gege.mn/contributors${q}`);
		expect(pageParam(url(''))).toBe(1);
		expect(pageParam(url('?page=3'))).toBe(3);
		expect(pageParam(url('?page=0'))).toBeNull();
		expect(pageParam(url('?reviewed=2'), 'reviewed')).toBe(2);
		expect(numberQuery(url('?before=9'), 'before')).toBe(9);
		expect(numberQuery(url(''), 'before')).toBeNull();
	});
});
