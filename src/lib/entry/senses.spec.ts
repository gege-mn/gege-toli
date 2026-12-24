import { expect, it } from 'vitest';
import type { Definition, Sense } from '#lib/definitions.ts';
import { sensesOf } from './senses.ts';

const definition = (n: number, ...senses: Sense[]): Definition => ({
	n,
	cyrillic: ['олон'],
	words: [1],
	senses
});

it('gives a sense two definitions share once, with what each says of it', () => {
	const senses = sensesOf([
		definition(
			1,
			{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон давхар'] },
			{ text: 'нийт', phrases: [{ text: 'олон түмэн' }] }
		),
		definition(
			2,
			{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон нийт'] },
			{ text: 'нийт', phrases: [{ text: 'олон түмэн', meaning: 'ард түмэн' }] }
		)
	]);
	expect(senses).toEqual([
		{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон давхар', 'олон нийт'] },
		{ text: 'нийт', phrases: [{ text: 'олон түмэн' }] }
	]);
});

it('keeps apart senses of another kind, and those that are only phrases', () => {
	const kept: Sense[] = [
		{ text: 'том', tags: ['хуучирсан'] },
		{ text: 'том' },
		{ text: '', phrases: [{ text: 'олон түмэн' }] },
		{ text: '', phrases: [{ text: 'олон нийт' }] }
	];
	expect(sensesOf([definition(1, ...kept.slice(0, 3)), definition(2, kept[3])])).toEqual(kept);
});
