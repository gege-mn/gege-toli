import { describe, expect, it } from 'vitest';
import { FIRST_OWN, type Definition, type Sense } from '#lib/definitions.ts';
import {
	creditLines,
	creditOfPhrases,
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
	groupsOf(definitions).flatMap(({ senses }) =>
		senses.map((sense) => ({ ...sense, credit: undefined }))
	);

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

describe('a definition written here', () => {
	const sense = (text: string) => ({ text });
	const own = (n: number, ...cyrillic: string[]): Definition => ({
		n: FIRST_OWN + n,
		cyrillic,
		words: [1],
		senses: [sense(`өөрийн${n}`)]
	});
	const words = (...definitions: Definition[]) =>
		groupsOf(definitions).map(({ form, homonym = '', senses }) => [
			`${form}${homonym}`,
			senses.map(({ text }) => text).join()
		]);

	it('stands with the word the dictionary has, though that has a number', () => {
		const authority = definition(1, ['авга', 3], sense('эрх'));
		expect(words(authority, own(0, 'авга'), own(1, 'авга'))).toEqual([
			['авга3', 'эрх,өөрийн0,өөрийн1']
		]);
		expect(meaningsOf(groupsOf([authority, own(0, 'авга')]), 'авга')).toMatchObject([
			{ n: 1, sense: { text: 'эрх' } },
			{ n: 2, sense: { text: 'өөрийн0' } }
		]);
		// Two definitions of one word are of one word.
		const more = definition(2, ['авга', 3], sense('ах'));
		expect(words(authority, more, own(0, 'авга'))).toEqual([['авга3', 'эрх,ах,өөрийн0']]);
	});

	it('stands apart, after them, where the dictionary has several words', () => {
		const set = [definition(1, ['авга', 1], sense('эрх')), definition(2, ['авга', 2], sense('ах'))];
		expect(words(...set, own(0, 'авга'), own(1, 'авга'))).toEqual([
			['авга1', 'эрх'],
			['авга2', 'ах'],
			['авга', 'өөрийн0,өөрийн1']
		]);
		const [unnumbered] = [definition(1, 'авга', sense('эрх'))];
		expect(words(unnumbered, set[1], own(0, 'авга'))).toHaveLength(3);
	});

	it('finds its word under a capital letter and in the entry’s other forms', () => {
		expect(words(definition(1, 'монгол', sense('улс')), own(0, 'Монгол'))).toEqual([
			['монгол', 'улс,өөрийн0']
		]);
		const other = definition(1, 'аариг', sense('ааруул'));
		expect(words(other, own(0, 'аараг', 'аариг'))).toEqual([['аариг', 'ааруул,өөрийн0']]);
		// Of two forms, each defined, its own comes first.
		expect(words(other, definition(2, 'аараг', sense('хурууд')), own(0, 'аараг', 'аариг'))).toEqual(
			[
				['аариг', 'ааруул'],
				['аараг', 'хурууд,өөрийн0']
			]
		);
	});

	it('is a word of its own where the dictionary has none', () => {
		expect(words(own(0, 'Монгол'), own(1, 'Монгол'))).toEqual([['Монгол', 'өөрийн0,өөрийн1']]);
	});
});

describe('whose the meanings are', () => {
	const by = (writers: number[], of: Definition) => ({ ...of, writers });
	const SET = { changed: [], wrote: [] };
	const lines = (...definitions: Definition[]) => creditLines(groupsOf(definitions));
	const [their, own] = [1, FIRST_OWN];

	it('is said once, under the last of them, where all are of the same', () => {
		const senses = [{ text: 'өнгө' }, { text: 'муу' }, { text: '', phrases: [{ text: 'хар ус' }] }];
		expect(lines(definition(their, 'хар', ...senses))).toEqual([null, null, SET]);
		expect(lines(definition(1, 'хар', senses[0]), definition(2, 'хар', senses[1]))).toEqual([
			null,
			SET
		]);
	});

	it('is told apart: toli.query.mn’s, changed here, or written here', () => {
		expect(
			lines(
				definition(1, 'хар', { text: 'өнгө' }),
				by([12, 5], definition(2, 'хар', { text: 'муу' }, { text: 'сэжиг' })),
				by([7], definition(own, 'хар', { text: 'хар цай' }))
			)
		).toEqual([SET, null, { changed: [12, 5], wrote: [] }, { changed: null, wrote: [7] }]);
	});

	it('is of everyone whose definitions share a sense', () => {
		const shared = { text: 'тоо үлэмж, их' };
		expect(
			lines(
				by([5], definition(1, 'олон', shared)),
				by([5, 12], definition(2, 'олон', { ...shared, examples: ['олон хонь'] })),
				by([7], definition(own, 'олон', shared))
			)
		).toEqual([{ changed: [5, 12], wrote: [7] }]);
	});

	it('goes with a phrase to where it stands', () => {
		const groups = groupsOf([
			definition(1, 'хар', { text: 'өнгө', phrases: [{ text: 'хар цай' }] }, { text: 'муу' }),
			by(
				[7],
				definition(own, 'хар', {
					text: '',
					phrases: [{ text: 'хар цай', meaning: 'сүүгүй цай' }]
				})
			)
		]);
		expect(creditLines(groups)).toEqual([{ changed: [], wrote: [7] }, SET]);
		expect(creditOfPhrases(groups)).toEqual({ changed: [], wrote: [7] });
	});

	it('leaves out the phrases under no sense where they stand elsewhere', () => {
		const groups = groupsOf([
			definition(1, 'хар', { text: 'өнгө' }),
			by([7], definition(own, 'хар', { text: '', phrases: [{ text: 'хар ус' }] }))
		]);
		expect(creditLines(groups)).toEqual([SET, { changed: null, wrote: [7] }]);
		expect(creditLines(groups, false)).toEqual([SET]);
		expect(creditOfPhrases(groups)).toEqual({ changed: null, wrote: [7] });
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
