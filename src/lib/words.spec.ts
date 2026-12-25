import { describe, expect, it } from 'vitest';
import { toScript } from './bichig/roman';
import { canonicalWord, checkWordFiles, formatWord, type Word } from './words';

const word = (over: Partial<Word> = {}): Word => ({
	id: 1,
	lang: 'mn',
	bichig: toScript('aγula'),
	roman: 'aγula',
	cyrillic: ['уул'],
	kind: over.names ? 'name' : 'word',
	status: 'unchecked',
	...over
});
const people = new Set([1]);
const line = (w: Word) => formatWord(canonicalWord(w)) + '\n';
const file = (...words: Word[]) => new Map([['a.jsonl', words.map(line).join('')]]);

describe('checkWordFiles', () => {
	it('accepts a well-formed file', () => {
		expect(checkWordFiles(file(word()), people)).toEqual([]);
	});

	it('escapes invisibles and rejects them raw', () => {
		const w = word({ bichig: toScript('aγula-yin'), roman: 'aγula-yin' });
		const line = formatWord(w);
		expect(line).toContain('\\u180E');
		expect(checkWordFiles(new Map([['a.jsonl', JSON.stringify(w) + '\n']]), people)).toContain(
			'a.jsonl: raw invisible character; write \\uXXXX'
		);
	});

	it('lets two entries share a spelling, each with its own number', () => {
		const other = word({ id: 2, cyrillic: ['агуул'] });
		expect(checkWordFiles(file(word(), other), people)).toEqual([]);
		expect(checkWordFiles(file(other, word()), people)[0]).toMatch(/out of order/);
		expect(checkWordFiles(file(word(), word()), people)).toContain(
			'id 1 is used twice'.replace(/^/, 'a.jsonl:2: ')
		);
	});

	it('gives a word the status its reviews make it', () => {
		const review = (by: number, date = '2026-11-28') => ({ by, date, basis: 'reviewed' as const });
		const problems = (over: Partial<Word>) =>
			checkWordFiles(file(word(over)), new Set([1, 2, 3, 4]));
		const all = [review(1), review(2), review(3), review(4)];
		expect(problems({ status: 'checked', reviews: all.slice(0, 1) })).toEqual([]);
		expect(problems({ status: 'checked', reviews: all.slice(0, 2) })).toEqual([]);
		expect(problems({ status: 'verified', reviews: all.slice(0, 3) })).toEqual([]);
		expect(problems({ status: 'verified', reviews: all })).toEqual([]);
		expect(problems({ status: 'rejected', reviews: all.slice(0, 1) })).toEqual([]);

		expect(problems({ status: 'checked' })[0]).toMatch(/nobody has confirmed is unchecked/);
		expect(problems({ reviews: all.slice(0, 1) })[0]).toMatch(/is checked, not unchecked/);
		expect(problems({ status: 'verified', reviews: all.slice(0, 2) })[0]).toMatch(/is checked/);
		expect(problems({ status: 'checked', reviews: all.slice(0, 3) })[0]).toMatch(/is verified/);
		expect(problems({ status: 'rejected' })[0]).toMatch(/without a review/);
		expect(problems({ status: 'checked', reviews: [review(1), review(1)] })[0]).toMatch(/two/);
		expect(
			problems({ status: 'checked', reviews: [review(1), review(2, '2026-11-27')] })[0]
		).toMatch(/order of their dates/);
	});

	it('requires every reviewer to be a contributor', () => {
		const reviews = [1, 2].map((by) => ({ by, date: '2026-11-28', basis: 'reviewed' as const }));
		expect(checkWordFiles(file(word({ status: 'checked', reviews })), people)).toEqual([
			'entry 1: reviewed by contributor 2, who is not in contributors.jsonl'
		]);
	});

	it('keeps capitals and spaces for a proper name only', () => {
		const name = word({
			bichig: toScript('bayan=öndür'),
			roman: 'bayan=öndür',
			cyrillic: ['Баян-Өндөр'],
			names: ['soum']
		});
		const file = (w: Word) => new Map([['ba.jsonl', line(w)]]);
		expect(checkWordFiles(file(name), people)).toEqual([]);
		expect(checkWordFiles(file({ ...name, kind: 'word', names: undefined }), people)[0]).toMatch(
			/lowercase/
		);
		expect(checkWordFiles(file({ ...name, cyrillic: ['баян-өндөр'] }), people)[0]).toMatch(
			/capitals/
		);
		expect(checkWordFiles(file({ ...name, names: ['person', 'soum'] }), people)[0]).toMatch(
			/not also something else/
		);
		expect(checkWordFiles(file({ ...name, bearers: 3 }), people)[0]).toMatch(/person/);
		for (const ok of ['Кот д’Ивуар', 'Эрүүл мэнд, спортын хороо'])
			expect(checkWordFiles(file({ ...name, cyrillic: [ok] }), people)).toEqual([]);
		for (const no of ["Кот д'Ивуар", 'Кот ’Ивуар', 'Эрүүл мэнд,спорт', 'Эрүүл мэнд,'])
			expect(checkWordFiles(file({ ...name, cyrillic: [no] }), people), no).toHaveLength(1);
	});

	it('calls a word what is one word in Cyrillic, and nothing else', () => {
		const problem = (over: Partial<Word>) => checkWordFiles(file(word(over)), people)[0];
		expect(problem({ kind: 'phrase' })).toMatch(/a phrase is several words/);
		expect(problem({ kind: 'form', cyrillic: ['уул ус'] })).toMatch(/a form is one word/);
		expect(problem({ cyrillic: ['уул ус'], kind: 'proverb', pos: ['noun'] })).toMatch(/has none/);
		expect(problem({ kind: 'thing' as Word['kind'] })).toMatch(/bad kind/);
		for (const kind of ['pair', 'phrase', 'idiom', 'proverb'] as const)
			expect(problem({ kind, cyrillic: ['уул-ус'] })).toBeUndefined();
	});

	it('takes up to three parts of speech, none twice', () => {
		const problem = (...pos: string[]) =>
			checkWordFiles(file(word({ pos: pos as Word['pos'] })), people)[0];
		expect(problem('noun')).toBeUndefined();
		expect(problem('postposition', 'noun', 'adverb')).toBeUndefined();
		for (const bad of [[], ['thing'], ['noun', 'noun'], ['noun', 'verb', 'adverb', 'particle']])
			expect(problem(...bad), bad.join()).toMatch(/bad pos/);
	});

	it('takes a name for what it names, and a people or a language for a word', () => {
		const problem = (over: Partial<Word>) => checkWordFiles(file(word(over)), people)[0];
		const name: Partial<Word> = { cyrillic: ['Уул'], kind: 'name' };
		expect(problem({ ...name, names: ['mountain', 'temple'] })).toBeUndefined();
		expect(problem(name)).toMatch(/names are missing/);
		expect(problem({ ...name, names: ['river', 'lake'] })).toMatch(/in that order/);
		expect(problem({ ...name, names: ['mountain'], pos: ['noun'] })).toMatch(/has none/);
		expect(problem({ kind: 'word', names: ['nation', 'language'], pos: ['noun'] })).toBeUndefined();
		expect(problem({ ...name, names: ['nation'] })).toMatch(/of a word, all others of a name/);
		expect(problem({ kind: 'word', names: ['mountain'] })).toMatch(/of a word, all others/);
	});

	it('takes a phrase and its abbreviation', () => {
		const phrase = word({
			bichig: toScript('aγula usu'),
			roman: 'aγula usu',
			cyrillic: ['уул ус'],
			kind: 'phrase',
			short: ['УУ'],
			en: 'mountains and waters'
		});
		expect(checkWordFiles(file(phrase), people)).toEqual([]);
		expect(checkWordFiles(file({ ...phrase, cyrillic: ['уул, ус'] }), people)).toEqual([]);
		expect(checkWordFiles(file({ ...phrase, short: ['UU'] }), people)[0]).toMatch(/abbreviations/);
	});

	it('ties a variant to the leading spelling of the same word', () => {
		const lead = word();
		const other = word({ id: 2, bichig: toScript('aγulan'), roman: 'aγulan', variantOf: 1 });
		expect(checkWordFiles(file(lead, other), people)).toEqual([]);
		expect(checkWordFiles(file(lead, { ...other, cyrillic: ['ус'] }), people)).toContain(
			'entry 2: variantOf an entry of another word'
		);
		expect(checkWordFiles(file({ ...lead, variantOf: 2 }, other), people)[0]).toMatch(
			/not a leading spelling/
		);
	});

	it('puts a place only in places', () => {
		const aimag = word({ cyrillic: ['Уул'], names: ['aimag'] });
		const soum = word({
			id: 2,
			bichig: toScript('aγulan'),
			roman: 'aγulan',
			cyrillic: ['Уулан'],
			names: ['soum'],
			within: { soum: [1] }
		});
		expect(checkWordFiles(file(aimag, soum), people)).toEqual([]);
		const problem = (within: unknown) =>
			checkWordFiles(file(aimag, { ...soum, within: within as Word['within'] }), people)[0];
		expect(problem([1])).toMatch(/says where a place lies/);
		expect(problem({})).toMatch(/says where a place lies/);
		expect(problem({ river: [1] })).toMatch(/says where a place lies/);
		expect(problem({ soum: [] })).toMatch(/lists the entries/);
		expect(problem({ soum: [2, 1] })).toMatch(/must be sorted/);
		expect(checkWordFiles(file(word(), soum), people)).toContain(
			'entry 2: within 1, which is not another place'
		);
	});
});
