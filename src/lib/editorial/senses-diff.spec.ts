import { describe, expect, it } from 'vitest';
import type { Sense } from '#lib/definitions.ts';
import { brief, diffPhrases, diffSenses, diffText, type Change } from './senses-diff.ts';

/** A text's pieces in one line: -went-, +came+. */
const told = (before: string, after: string) =>
	diffText(before, after)
		.map(({ change, text }) => ({ same: text, removed: `-${text}-`, added: `+${text}+` })[change])
		.join('');

describe('a text that changed', () => {
	it('marks the words that went and those that came in their place', () => {
		expect(told('сахлын хар өнгө', 'сахлын улаан өнгө')).toBe('сахлын -хар-+улаан+ өнгө');
		expect(told('хар өнгө', 'хар өнгө, зүс')).toBe('хар өнгө+, зүс+');
		expect(told('нэг, хоёр, гурав', 'нэг, гурав')).toBe('нэг, -хоёр, -гурав');
		expect(told('өнгө', 'өнгө')).toBe('өнгө');
		expect(told('', 'өнгө')).toBe('+өнгө+');
	});

	it('takes two changes beside each other as one', () => {
		expect(told('их хар том морь унав ирэв', 'их саарал бага морь унав ирэв')).toBe(
			'их -хар том-+саарал бага+ морь унав ирэв'
		);
	});

	it('shows one that is written anew whole', () => {
		expect(told('сахлын хар өнгө', 'нүүрсний будаг')).toBe('-сахлын хар өнгө-+нүүрсний будаг+');
	});

	it('gives back both texts, whatever changed', () => {
		const words = ['хар', 'ус', 'өнгө', ',', ' ', ' ', '; ', 'морь'];
		let seed = 7;
		const next = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
		const text = () => Array.from({ length: next(14) }, () => words[next(words.length)]).join('');
		for (let i = 0; i < 500; i++) {
			const [before, after] = [text(), text()];
			const without = (change: string) =>
				diffText(before, after)
					.filter((piece) => piece.change !== change)
					.map((piece) => piece.text)
					.join('');
			expect(without('added')).toBe(before);
			expect(without('removed')).toBe(after);
		}
	});
});

describe('a long text in a list', () => {
	const words = (n: number) => Array.from({ length: n }, (_, i) => `үг${i}`).join(' ');

	it('has what changed, with a few words around it', () => {
		const [before, after] = [`${words(60)} хар ${words(60)}`, `${words(60)} улаан ${words(60)}`];
		const pieces = brief(diffText(before, after));
		expect(pieces.map(({ change }) => change)).toEqual(['same', 'removed', 'added', 'same']);
		expect(pieces[0].text).toMatch(/^… үг\d+ .* үг59 $/);
		expect(pieces.slice(1, 3).map(({ text }) => text)).toEqual(['хар', 'улаан']);
		expect(pieces[3].text).toMatch(/^ үг0 .*…$/);
		expect(pieces[0].text.length + pieces[3].text.length).toBeLessThan(80);
	});

	it('is as it is where it is short, and cut where all of it is new', () => {
		const short = diffText('хар өнгө', 'улаан өнгө');
		expect(brief(short)).toEqual(short);
		const [piece, ...more] = brief(diffText('', words(100)));
		expect(more).toEqual([]);
		expect(piece.text).toMatch(/…$/);
		expect(piece.text.length).toBeLessThan(200);
	});
});

describe('senses that changed', () => {
	const summary = (changes: readonly Change<{ text: string }>[]) =>
		changes.map(
			({ change, before, after, moved }) =>
				`${change}${moved ? ' moved' : ''}: ${(after ?? before)!.text}`
		);
	const A: Sense = { text: 'хар өнгө' };
	const B: Sense = { text: 'муу санаа' };
	const C: Sense = { text: 'сэжиг бүхий' };

	it('are told from those that did not', () => {
		expect(summary(diffSenses([A, B, C], [A, { ...B, examples: ['хар санаа'] }, C]))).toEqual([
			'same: хар өнгө',
			'changed: муу санаа',
			'same: сэжиг бүхий'
		]);
		expect(summary(diffSenses([A, B], [A, { text: 'муу санаа, сэтгэл' }]))).toEqual([
			'same: хар өнгө',
			'changed: муу санаа, сэтгэл'
		]);
	});

	it('are new, or gone from where they stood', () => {
		expect(summary(diffSenses([A, B, C], [A, C, { text: 'нэр' }]))).toEqual([
			'same: хар өнгө',
			'removed: муу санаа',
			'same: сэжиг бүхий',
			'added: нэр'
		]);
		expect(summary(diffSenses([], [A]))).toEqual(['added: хар өнгө']);
		expect(summary(diffSenses([A, B], []))).toEqual(['removed: хар өнгө', 'removed: муу санаа']);
	});

	it('are said to have moved, though nothing else of them changed', () => {
		expect(summary(diffSenses([A, B, C], [C, A, B]))).toEqual([
			'same moved: сэжиг бүхий',
			'same: хар өнгө',
			'same: муу санаа'
		]);
	});

	it('are known by their phrases where they say nothing', () => {
		const phrases = [{ text: 'хар ус' }, { text: 'хар цай' }];
		const more = { text: '', phrases: [...phrases, { text: 'хар үс' }] };
		expect(summary(diffSenses([A, { text: '', phrases }], [A, more]))).toEqual([
			'same: хар өнгө',
			'changed: '
		]);
	});

	it('have the one phrase that changed among many that did not', () => {
		const many = Array.from({ length: 94 }, (_, i) => ({ text: `ус ${i}а` }));
		const changed = many.with(40, { ...many[40], meaning: 'усны нэр' } as (typeof many)[number]);
		const found = diffPhrases({ ...A, phrases: many }, { ...A, phrases: changed });
		expect(found.filter(({ change }) => change !== 'same')).toEqual([
			{ change: 'changed', before: many[40], after: changed[40], moved: false }
		]);
		expect(found.some(({ moved }) => moved)).toBe(false);
	});
});
