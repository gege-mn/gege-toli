import { expect, it } from 'vitest';
import type { Word } from '../words.ts';
import { standing, TEXT_SPAN, textNumber } from './standing.ts';

const entry = (over: Partial<Word> = {}) => ({ id: 1, status: 'unreviewed', ...over }) as Word;

it('puts words first, then places, bodies and people, the most borne first, and rejected last', () => {
	const review = { by: 1, date: '2026-12-24', basis: 'reviewed' } as const;
	const order = [
		entry({ status: 'ruled', review }),
		entry({ status: 'proposed' }),
		entry(),
		entry({ status: 'rejected', review }),
		entry({ names: ['country'] }),
		entry({ names: ['body'], status: 'ruled', review }),
		entry({ names: ['person'], bearers: 2_000_000 }),
		entry({ names: ['person'], bearers: 900 }),
		entry({ names: ['person'], bearers: 899, status: 'ruled', review }),
		entry({ names: ['person'], bearers: 899 }),
		entry({ names: ['person'] })
	].map(standing);
	expect(new Set(order).size).toBe(order.length);
	expect(order).toEqual([...order].sort((a, b) => a - b));
});

it('numbers a text exactly, with its standing and its entry in the number', () => {
	const last = entry({ id: TEXT_SPAN - 1, names: ['person'], status: 'rejected' });
	expect(Number.isSafeInteger(textNumber(last))).toBe(true);
	expect(textNumber(last) % TEXT_SPAN).toBe(last.id);
	expect(Math.floor(textNumber(last) / TEXT_SPAN)).toBe(standing(last));
});
