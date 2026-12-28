import { describe, expect, it } from 'vitest';
import type { Definition, Sense } from '#lib/definitions.ts';
import {
	groupsOf,
	isTabbed,
	lettered,
	meaningsOf,
	nameOf,
	narrow,
	OTHER,
	OWN,
	phrasesOf,
	waysToNarrow
} from './senses.ts';

const definition = (n: number, form: string | [string, number], ...senses: Sense[]): Definition => {
	const [headword, homonym] = typeof form === 'string' ? [form] : form;
	return { n, cyrillic: [headword], ...(homonym && { homonym }), words: [1], senses };
};
const sensesOf = (...definitions: Definition[]) =>
	groupsOf(definitions).flatMap(({ senses }) => senses);

describe('the senses of an entry', () => {
	it('stand once where two definitions share one, with what each says of it', () => {
		expect(
			sensesOf(
				definition(
					1,
					'олон',
					{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон давхар'] },
					{ text: 'нийт', phrases: [{ text: 'олон түмэн' }] }
				),
				definition(
					2,
					'олон',
					{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон нийт'] },
					{ text: 'нийт', phrases: [{ text: 'олон түмэн', meaning: 'ард түмэн' }] }
				)
			)
		).toEqual([
			{ text: 'тоо үлэмж, их', examples: ['олон хонь', 'олон давхар', 'олон нийт'] },
			{ text: 'нийт', phrases: [{ text: 'олон түмэн', meaning: 'ард түмэн' }] }
		]);
	});

	it('are apart where they are of another kind, or only phrases', () => {
		const kept: Sense[] = [
			{ text: 'том', tags: ['хуучирсан'] },
			{ text: 'том' },
			{ text: '', phrases: [{ text: 'олон түмэн' }] },
			{ text: '', phrases: [{ text: 'олон нийт' }] }
		];
		expect(
			sensesOf(definition(1, 'олон', ...kept.slice(0, 3)), definition(2, 'олон', kept[3]))
		).toEqual(kept);
	});

	it('have each phrase once, but one that means something else under each', () => {
		const senses = sensesOf(
			definition(
				1,
				'хөл',
				{
					text: 'эрхтэн',
					phrases: [
						{ text: 'хөл нүцгэн', meaning: 'гуталгүй', examples: ['хөл нүцгэн явах'] },
						{ text: 'хөл тавих', meaning: 'гишгэх' }
					]
				},
				{ text: '', phrases: [{ text: 'хөл нүцгэн', examples: ['хөл нүцгэн гүйх'] }] },
				{ text: 'доод тал', phrases: [{ text: 'хөл тавих', meaning: 'эхлэх' }] }
			)
		);
		expect(senses).toEqual([
			{
				text: 'эрхтэн',
				phrases: [
					{
						text: 'хөл нүцгэн',
						meaning: 'гуталгүй',
						examples: ['хөл нүцгэн явах', 'хөл нүцгэн гүйх']
					},
					{ text: 'хөл тавих', meaning: 'гишгэх' }
				]
			},
			// The sense that had nothing but the repeated phrase is gone with it.
			{ text: 'доод тал', phrases: [{ text: 'хөл тавих', meaning: 'эхлэх' }] }
		]);
	});

	it('leave the definitions as they were given', () => {
		const given = [
			definition(1, 'ус', { text: 'шингэн', phrases: [{ text: 'ус уух' }] }),
			definition(2, 'ус', { text: 'шингэн', phrases: [{ text: 'ус уух', meaning: 'ундаалах' }] })
		];
		const before = structuredClone(given);
		groupsOf(given);
		expect(given).toEqual(before);
	});
});

describe('the meanings of a page', () => {
	const said = (headword: string, ...definitions: Definition[]) =>
		meaningsOf(groupsOf(definitions), headword).map(({ sense, of, n, word }) => [
			word ? word.form + (word.homonym ?? '') : null,
			n ?? null,
			of,
			sense.text
		]);

	it('are numbered word by word, and all through the entry for their phrases', () => {
		expect(
			said(
				'хар',
				definition(1, 'хар', { text: 'өнгө' }, { text: '', phrases: [{ text: 'хар ус' }] }),
				definition(2, 'хар', { text: 'муу' }),
				definition(3, ['хар', 2], { text: 'сэжиг' }),
				definition(4, ['хар', 3], { text: 'хавсран' }, { text: 'хүн' })
			)
		).toEqual([
			[null, 1, 1, 'өнгө'],
			[null, 2, 2, 'муу'],
			['хар2', null, 3, 'сэжиг'],
			['хар3', 1, 4, 'хавсран'],
			[null, 2, 5, 'хүн']
		]);
	});

	it('have no number where there is one, and no name where there is one word', () => {
		expect(said('ган', definition(1, ['ган', 2], { text: 'төмөр' }))).toEqual([
			[null, null, 1, 'төмөр']
		]);
	});

	it('name every word but the headword itself, with a number only where two are written alike', () => {
		expect(
			said(
				'айхтар',
				definition(1, 'айхавтар', { text: 'аймаар' }),
				definition(2, 'айхтар', { text: 'их' })
			)
		).toEqual([
			['айхавтар', null, 1, 'аймаар'],
			['айхтар', null, 2, 'их']
		]);
		expect(
			said(
				'нил',
				definition(1, ['нил', 1], { text: 'нэг' }),
				definition(2, ['нил', 2], { text: 'хоёр' }),
				definition(3, ['нял', 1], { text: 'гурав' })
			).map(([word]) => word)
		).toEqual(['нил1', 'нил2', 'нял']);
	});
});

const PHRASES = [
	{ text: 'хар хүрэн', meaning: 'гүн хүрэн' },
	{ text: 'хар цай', meaning: 'сүүгүй цай' },
	{ text: 'хар-ус' }
];
const HAR = groupsOf([
	definition(
		1,
		'хар',
		{ text: 'цагааны эсрэг, хөө', phrases: PHRASES },
		{ text: '', phrases: [{ text: 'хар аяндаа', meaning: 'өөрөө' }] },
		{ text: 'муу санаа', phrases: [{ text: 'хар мөр', meaning: 'муу мөр' }] }
	)
]);
const ENTRIES = {
	'хар цай': { id: 5, bichig: '\u182C\u1820\u1837\u180E\u1820 \u1834\u1820\u1822' }
};

describe('the phrases of an entry', () => {
	const phrases = phrasesOf(HAR);
	const texts = (options: Parameters<typeof narrow>[2]) =>
		narrow(phrases, ENTRIES, options).map(({ text }) => text);

	it('are one list, each with the number of its sense', () => {
		expect(phrases.map(({ text, of }) => [text, of])).toEqual([
			['хар хүрэн', 1],
			['хар цай', 1],
			['хар-ус', 1],
			['хар аяндаа', null],
			['хар мөр', 2]
		]);
	});

	it('are narrowed to a sense, to those under none, or to those with an entry', () => {
		expect(waysToNarrow(phrases, ENTRIES)).toEqual([
			{ value: '1', count: 3 },
			{ value: '2', count: 1 },
			{ value: OTHER, count: 1 },
			{ value: OWN, count: 1 }
		]);
		expect(texts({ way: '2' })).toEqual(['хар мөр']);
		expect(texts({ way: OTHER })).toEqual(['хар аяндаа']);
		expect(texts({ way: OWN })).toEqual(['хар цай']);
		expect(texts({})).toHaveLength(5);
	});

	it('are not narrowed to what is all of them', () => {
		const one = phrases.filter(({ of }) => of === 1);
		expect(waysToNarrow(one, {})).toEqual([]);
		expect(waysToNarrow(one, ENTRIES)).toEqual([{ value: OWN, count: 1 }]);
	});

	it('are found by how they are written, in either script, and by what they mean', () => {
		expect(texts({ typed: 'ХАР ЦА' })).toEqual(['хар цай']);
		expect(texts({ typed: 'харус' })).toEqual(['хар-ус']);
		expect(texts({ typed: 'сүүгүй' })).toEqual(['хар цай']);
		expect(texts({ typed: '\u1834\u1820\u1822' })).toEqual(['хар цай']);
		expect(texts({ typed: 'мөр', way: '1' })).toEqual([]);
		// Latin letters that look like Cyrillic ones do not find everything with an а in it.
		expect(texts({ typed: 'qar' })).toEqual([]);
		expect(texts({ typed: '  ' })).toHaveLength(5);
	});

	it('have tabs of their own only where they are many, and the word means something', () => {
		const many = Array.from({ length: 7 }, (_, i) => ({ text: `ус ${i}` }));
		const page = (text: string, count: number) =>
			isTabbed(groupsOf([definition(1, 'ус', { text, phrases: many.slice(0, count) })]));
		expect(page('шингэн', 7)).toBe(true);
		expect(page('шингэн', 6)).toBe(false);
		expect(page('', 7)).toBe(false);
	});
});

it('names a sense by the first thing it says, cut at a word’s end', () => {
	expect(nameOf('цагааны эсрэг, хөө, нүүрсний өнгө')).toBe('цагааны эсрэг');
	expect(nameOf('Өнгө. Хар цаас')).toBe('Өнгө');
	expect(nameOf('(хуучин) амьтны газар гишгэх эрхтэн')).toBe('амьтны газар гишгэх…');
	expect(nameOf('…')).toBe('…');
});

it('takes the lettered meanings of a phrase apart, and leaves every other text whole', () => {
	expect(lettered('а. нэгэн зүйл цай; б. сүлээгүй цай')).toEqual([
		'нэгэн зүйл цай',
		'сүлээгүй цай'
	]);
	expect(lettered('а. нэг. б. хоёр; в. гурав')).toEqual(['нэг', 'хоёр', 'гурав']);
	for (const whole of [
		'гүн хүрэн',
		'а. ялаас мултрах',
		'албыг гүйцэтгэх б. юмыг хуумгай хийх',
		'тоолох нь: а. Адьяа; б. Ням',
		'хоёр метр 3 м. 2 см.'
	])
		expect(lettered(whole)).toEqual([whole]);
});
