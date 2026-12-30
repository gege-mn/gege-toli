import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Definition, Sense } from '#lib/definitions.ts';
import {
	arrange,
	emptyPhrase,
	emptySense,
	errorsIn,
	fieldOf,
	kindsFor,
	placeOf,
	readSenses,
	senseForms,
	sensesFrom,
	type SenseForm
} from './meaning.ts';

/** What a browser posts of the form. */
function posted(forms: readonly SenseForm[]): FormData {
	const post = new FormData();
	const lines = (text: string) => text.replaceAll('\n', '\r\n');
	forms.forEach((form, s) => {
		post.append(fieldOf('text', s), lines(form.text));
		for (const kind of kindsFor(form))
			if (form.tags.includes(kind)) post.append(fieldOf('tag', s), kind);
		post.append(fieldOf('examples', s), lines(form.examples));
		form.phrases.forEach((phrase, p) => {
			for (const part of ['text', 'meaning', 'examples'] as const)
				post.append(fieldOf(part, s, p), lines(phrase[part]));
		});
	});
	return post;
}

const HAR: Sense[] = [
	{ text: 'өнгө', tags: ['шилжсэн'], examples: ['хар морь', 'хар ус'] },
	{
		text: '',
		phrases: [
			{ text: 'хар цай', meaning: 'сүүгүй цай', examples: ['хар цай уух'] },
			{ text: 'хар үс' }
		]
	}
];

describe('the form of a meaning', () => {
	it('gives back every definition of the set as it was, though a post has carried it', () => {
		const lines = readFileSync('definitions/definitions.jsonl', 'utf8').trimEnd().split('\n');
		const changed = lines.filter((line) => {
			const { senses } = JSON.parse(line) as Definition;
			const forms = senseForms(senses);
			const back = sensesFrom(readSenses(posted(forms)));
			return (
				JSON.stringify(back) !== JSON.stringify(senses) ||
				Object.keys(errorsIn(forms, senses)).length > 0
			);
		});
		expect(changed).toEqual([]);
	}, 60_000);

	it('keeps the rows in their order, though a post is not', () => {
		const post = new FormData();
		for (const name of ['s10-text', 's2-text', 's2-p10-text', 's2-p9-text', 'n', 's2-p1-tag'])
			post.append(name, name);
		expect(readSenses(post)).toEqual([
			{
				...emptySense(),
				text: 's2-text',
				phrases: [
					{ ...emptyPhrase(), text: 's2-p9-text' },
					{ ...emptyPhrase(), text: 's2-p10-text' }
				]
			},
			{ ...emptySense(), text: 's10-text' }
		]);
	});

	it('leaves out what is empty, and what does not show in what was pasted', () => {
		const forms = [
			emptySense(),
			{
				text: ' сахлын\u00A0 өн\u00ADгө\n',
				tags: [],
				examples: '\n хар  сахал \n\n',
				phrases: [emptyPhrase(), { text: '\u200Bхар ус', meaning: ' ', examples: '' }]
			}
		];
		expect(sensesFrom(forms)).toEqual([
			{ text: 'сахлын өнгө', examples: ['хар сахал'], phrases: [{ text: 'хар ус' }] }
		]);
		expect(placeOf(forms, 0)).toBe(1);
		expect(errorsIn(forms)).toEqual({});
	});

	it('says of each field what is wrong with it', () => {
		const of = (form: Partial<SenseForm>) => errorsIn([{ ...emptySense(), ...form }]);
		expect(of({})).toEqual({ 's0-text': 'required' });
		expect(of({ examples: 'хар ус' })).toEqual({ 's0-text': 'required' });
		expect(of({ tags: ['ургамал'] })).toEqual({ 's0-text': 'required' });
		expect(of({ text: 'ᠬᠠᠷᠠ' })).toEqual({ 's0-text': 'inCyrillic' });
		expect(of({ text: 'а'.repeat(4001) })).toEqual({ 's0-text': 'long' });
		expect(of({ text: 'а', tags: ['шинэ'] })).toEqual({ 's0-tag': 'choose' });
		expect(of({ text: 'а', examples: 'б'.repeat(501) })).toEqual({ 's0-examples': 'long' });
		const phrase = (row: Partial<SenseForm['phrases'][number]>) =>
			of({ text: 'а', phrases: [emptyPhrase(), { ...emptyPhrase(), ...row }] });
		expect(phrase({ meaning: 'сүүгүй цай' })).toEqual({ 's0-p1-text': 'required' });
		expect(phrase({ text: 'ᠬᠠᠷᠠ' })).toEqual({ 's0-p1-text': 'inCyrillic' });
		expect(phrase({ text: 'хар', meaning: 'а'.repeat(1001), examples: 'б'.repeat(501) })).toEqual({
			's0-p1-meaning': 'long',
			's0-p1-examples': 'long'
		});
		const long = { ...emptySense(), text: 'а'.repeat(3900) };
		expect(errorsIn(Array.from({ length: 6 }, () => long))).toEqual({ form: 'long' });
	});

	it('lets only a sense that had no text go without one', () => {
		const phrases = [{ text: 'хар ус', meaning: 'уух ус' }];
		const before: Sense[] = [
			{ text: 'өнгө', examples: ['хар морь'], phrases },
			{ text: '', tags: ['шилжсэн'], phrases: [{ text: 'хар цай' }] }
		];
		const wrongIn = (change: (forms: SenseForm[]) => void) => {
			const forms = senseForms(before);
			change(forms);
			return errorsIn(forms, before);
		};
		expect(wrongIn(() => {})).toEqual({});
		expect(wrongIn((forms) => (forms[0].text = ' '))).toEqual({ 's0-text': 'required' });
		// Whatever is done to its phrases, and wherever it stands.
		expect(wrongIn((forms) => (forms[1].phrases[0].text = 'хар цайны'))).toEqual({});
		expect(wrongIn((forms) => forms.reverse())).toEqual({});
		expect(
			wrongIn((forms) => {
				forms[0].text = '';
				forms.reverse();
			})
		).toEqual({ 's1-text': 'required' });
		// One that is new has to say something.
		expect(wrongIn((forms) => forms.push(senseForms([{ text: '', phrases }])[0]))).toEqual({
			's2-text': 'required'
		});
		expect(errorsIn(senseForms(before))).toEqual({ 's1-text': 'required' });
	});

	it('adds, moves and takes out, and says where to go on', () => {
		const texts = (senses: SenseForm[]) => senses.map(({ text }) => text).join();
		const senses = ['a', 'b', 'c'].map((text) => ({ ...emptySense(), text }));
		expect(arrange(senses, 'sense-up-2')).toBe('s1-text');
		expect(texts(senses)).toBe('a,c,b');
		expect(arrange(senses, 'sense-down-0')).toBe('s1-text');
		expect(texts(senses)).toBe('c,a,b');
		for (const past of ['sense-up-0', 'sense-down-2', 'sense-up-9', 'phrase-add-9', 'nonsense'])
			arrange(senses, past);
		expect(texts(senses)).toBe('c,a,b');
		expect(arrange(senses, 'sense-out-2')).toBe('s1-text');
		expect(arrange(senses, 'sense-add')).toBe('s2-text');
		expect(texts(senses)).toBe('c,a,');

		const [form] = senseForms(HAR.slice(1));
		expect(arrange([form], 'phrase-add-0')).toBe('s0-p2-text');
		expect(form.phrases.map(({ text }) => text)).toEqual(['хар цай', 'хар үс', '']);
		expect(arrange([form], 'phrase-out-0-0')).toBe('s0-p0-text');
		expect(form.phrases[0]).toEqual({ text: 'хар үс', meaning: '', examples: '' });
		const one = [form];
		arrange(one, 'sense-out-0');
		expect(one).toEqual([form]);
	});
});
