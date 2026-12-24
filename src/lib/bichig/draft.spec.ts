import { describe, expect, it } from 'vitest';
import { draftFromCyrillic } from './draft';
import { toScript } from './roman';

describe('draftFromCyrillic', () => {
	it('offers readings best first, each with its romanization', () => {
		const list = draftFromCyrillic('хар');
		expect(list.length).toBeGreaterThan(1);
		expect(list[0]).toMatchObject({ script: toScript('qar-a'), roman: 'qar-a' });
		for (const c of list) expect(toScript(c.roman)).toBe(c.script);
		const total = list.reduce((n, c) => n + c.confidence, 0);
		expect(total).toBeCloseTo(1);
	});

	it('writes suffixes after MVS', () => {
		expect(draftFromCyrillic(' хотод ')[0]?.script).toBe(toScript('qota-du'));
	});

	it('marks verb forms and guesses', () => {
		const [c] = draftFromCyrillic('хүлээгээд');
		expect(c?.verbForm).toBe(true);
		expect(['lexicon', 'harvested', 'toli', 'guess']).toContain(c?.provenance);
	});

	it('gives one reading of the whole when the converter splits the word', () => {
		const list = draftFromCyrillic('мэдэхгүй');
		expect(list).toHaveLength(1);
		expect(list[0]?.script).toBe(toScript('medekü ügei'));
		expect(list[0]?.roman).toBe('medekü ügei');
	});

	it('has nothing for no Cyrillic word', () => {
		expect(draftFromCyrillic('')).toEqual([]);
		expect(draftFromCyrillic('   ')).toEqual([]);
		expect(draftFromCyrillic('abc')).toEqual([]);
	});

	it('caps the candidates', () => {
		expect(draftFromCyrillic('хар', 1)).toHaveLength(1);
	});
});
