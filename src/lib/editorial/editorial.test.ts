import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { problemErrors, refusalErrors } from './errors.ts';
import { cleanCyrillic, cleanEnglish, emptyForm, formOf, kindOf, proposalFrom } from './form.ts';
import { splitParts } from './split.ts';
import { diffProposal, keepUnshown, sameProposal, type Proposal } from './diff.ts';
import { wordProblems, type Names } from '../words.ts';

const word: Proposal = {
	lang: 'mn',
	bichig: toScript('abdaγ'),
	roman: 'abdaγ',
	cyrillic: ['авдаг', 'авдаггүй', 'авдагаас'],
	kind: 'form',
	misspellings: [{ roman: 'abtaγ', bichig: toScript('abtaγ') }]
};

const river: Proposal = {
	lang: 'mn',
	bichig: toScript('orqun'),
	roman: 'orqun',
	cyrillic: ['Орхон', 'Орхон гол'],
	short: ['ОА'],
	en: 'Orkhon',
	kind: 'name',
	names: ['aimag', 'soum', 'river'],
	within: { soum: [100_001], river: [100_001, 100_007] },
	variantOf: 100_009
};
const dorji: Proposal = {
	lang: 'mn',
	bichig: toScript('dorji'),
	roman: 'dorji',
	cyrillic: ['Дорж'],
	kind: 'name',
	names: ['person'],
	origin: ['bo', 'sa'],
	bearers: 11_875
};
const mongol: Proposal = {
	lang: 'mn',
	bichig: toScript('mongγol'),
	roman: 'mongγol',
	cyrillic: ['Монгол'],
	kind: 'name',
	names: ['country'],
	code: 'MN'
};

describe('the word form', () => {
	it('gives back the proposal it started from, with what it does not show', () => {
		for (const p of [word, river, dorji, mongol]) {
			expect(proposalFrom(formOf(p), p)).toEqual(p);
			expect(wordProblems({ id: 1, ...p, status: 'unchecked' })).toEqual([]);
		}
	});

	it('keeps the names, abbreviations and English name of an entry it does not show them of', () => {
		const { names, short, en, ...form } = formOf(river);
		expect({ names, short, en }).toEqual({ names: 'aimag', short: ['ОА'], en: 'Orkhon' });
		expect(proposalFrom(form, river)).toEqual(river);
		expect(proposalFrom({ ...form, short: [''], en: ' ' }, river)).toEqual({
			...river,
			short: undefined,
			en: undefined
		});
	});

	it('keeps a proper name’s capitals and spaces, and lowercases a phrase', () => {
		const typed = { ...emptyForm(), cyrillic: ['  Ерөнхий   Сайд '], roman: 'yerüngkei sayid' };
		expect(proposalFrom(typed).cyrillic).toEqual(['ерөнхий сайд']);
		expect(proposalFrom({ ...typed, names: 'body' })).toMatchObject({
			cyrillic: ['Ерөнхий Сайд'],
			names: ['body']
		});
		const form = { ...formOf(dorji), names: undefined };
		expect(proposalFrom({ ...form, cyrillic: ['Доржи'] }, dorji).cyrillic).toEqual(['Доржи']);
		expect(proposalFrom({ ...form, cyrillic: ['Уул'] }, word).cyrillic).toEqual(['уул']);
	});

	it('drops what a word that names something else cannot have', () => {
		const as = (p: Proposal, names: 'place' | 'person' | 'country' | '') =>
			proposalFrom({ ...formOf(p), names }, p);
		expect(as(river, 'person')).toEqual({ ...river, names: ['person'], within: undefined });
		expect(as(river, 'place')).toEqual({
			...river,
			names: ['place'],
			within: { place: [100_001, 100_007] }
		});
		expect(as(mongol, 'place').code).toBeUndefined();
		expect(as(dorji, '')).toEqual({
			...dorji,
			kind: 'word',
			cyrillic: ['дорж'],
			names: undefined,
			origin: undefined,
			bearers: undefined
		});
	});

	it('tells the kind by what was picked, how it is written and what it names', () => {
		expect(kindOf('word', ['ном'])).toBe('word');
		expect(kindOf('word', ['төмөр зам'])).toBe('phrase');
		expect(kindOf('word', ['хөх-ногоон'])).toBe('word');
		expect(kindOf('word', ['өнөөдөр', 'энэ өдөр'])).toBe('word');
		expect(kindOf('phrase', ['ном'])).toBe('word');
		expect(kindOf('form', ['номоос'])).toBe('form');
		expect(kindOf('pair', ['ах дүү'])).toBe('pair');
		expect(kindOf('idiom', ['гар татах'])).toBe('idiom');
		expect(kindOf('idiom', [' ', ''])).toBe('idiom');
		expect(kindOf('word', ['Туул'], 'river')).toBe('name');
		expect(kindOf('word', ['халх'], 'nation')).toBe('word');
		expect(kindOf('word', ['франц хэл'], 'language')).toBe('phrase');
		expect(kindOf('name', ['туул'], '')).toBe('word');
	});

	it('keeps the parts of speech in their order, and none on a name or a proverb', () => {
		const typed = { ...emptyForm(), cyrillic: ['өмнө'], roman: 'emün-e' };
		const pos = ['noun', 'adverb', 'postposition'] as const;
		expect(proposalFrom({ ...typed, pos: [...pos] }).pos).toEqual(pos);
		expect(proposalFrom({ ...typed, pos: [...pos], names: 'place' }).pos).toBeUndefined();
		const saying = { ...typed, cyrillic: ['явсан нохой яс зууна'], pos: [...pos] };
		expect(proposalFrom({ ...saying, kind: 'proverb' }).pos).toBeUndefined();
		expect(proposalFrom({ ...saying, kind: 'idiom' }).pos).toEqual(pos);
	});

	it('writes an English name with the dictionary’s apostrophe', () => {
		expect(cleanEnglish("  People's   Khural ")).toBe('People’s Khural');
	});

	it('writes a comma and a name’s apostrophe in Cyrillic as the dictionary does', () => {
		expect(cleanCyrillic('жижиг ,дунд үйлдвэр')).toBe('жижиг, дунд үйлдвэр');
		expect(cleanCyrillic('Хүнс,хөдөө аж ахуй', true)).toBe('Хүнс, хөдөө аж ахуй');
		expect(cleanCyrillic("Кот  д'Ивуар", true)).toBe('Кот д’Ивуар');
	});

	it('drops empty rows, lowercases Cyrillic and romanizes a bichig it was not told the romanization of', () => {
		expect(cleanCyrillic('  Ийм ')).toBe('ийм');
		const p = proposalFrom({
			bichig: toScript('eimü'),
			roman: 'not this',
			cyrillic: ['ийм', ''],
			kind: 'word',
			pos: [],
			misspellings: [{ bichig: '', roman: '' }],
			unstableN: false
		});
		expect(p).toEqual({
			lang: 'mn',
			bichig: toScript('eimü'),
			roman: 'eimü',
			cyrillic: ['ийм'],
			kind: 'word'
		});
	});
});

describe('refusals as field errors', () => {
	it('puts each problem the domain names on its field, and the rest on the form', () => {
		expect(
			problemErrors([
				'missing cyrillic',
				'evidence is over 2000 characters',
				'misspelling ᠠ is entry 4',
				'something else'
			])
		).toEqual({ cyrillic: 'cyrillic', evidence: 'long', misspellings: 'isWord', form: 'invalid' });
		expect(refusalErrors('stale', [])).toEqual({ form: 'stale' });
		expect(refusalErrors('same-editor', [])).toEqual({ form: 'sameEditor' });
	});
});

describe('the refusals of a name’s fields', () => {
	it('puts each on its field', () => {
		const of = (over: Partial<Record<keyof Proposal, unknown>>) =>
			problemErrors(wordProblems({ id: 1, ...river, status: 'unchecked', ...over }));
		expect(of({ cyrillic: ['орхон'] })).toEqual({ cyrillic: 'proper' });
		expect(of({ kind: 'word', names: undefined, within: undefined, cyrillic: ['уул,'] })).toEqual({
			cyrillic: 'cyrillic'
		});
		expect(of({ short: ['О2'] })).toEqual({ short: 'short' });
		expect(of({ en: 'Орхон' })).toEqual({ en: 'english' });
		expect(of({ names: ['river', 'aimag'] })).toEqual({ names: 'choose' });
		expect(problemErrors(['variantOf 7, which is another word'])).toEqual({ cyrillic: 'variant' });
		expect(problemErrors(['entry 9 is variantOf this one, which is another word'])).toEqual({
			cyrillic: 'variant'
		});
		expect(
			problemErrors([
				'entry 9 is within this one, which is no longer a place',
				'entry 9 is variantOf this one, which is not a leading spelling'
			])
		).toEqual({ names: 'held', status: 'held' });
		expect(problemErrors(['misspelling qan uul is entry 4'])).toEqual({ misspellings: 'isWord' });
	});
});

describe('the difference of two proposals', () => {
	it('is none while every field is the same, another romanization aside', () => {
		expect(sameProposal(river, { ...river, roman: 'orqon' })).toBe(true);
		const others: Partial<Proposal>[] = [
			{ short: undefined },
			{ en: 'Orkhon River' },
			{ names: ['aimag', 'soum'] },
			{ within: { soum: [100_001] } },
			{ variantOf: undefined }
		];
		for (const over of others) expect(sameProposal(river, { ...river, ...over })).toBe(false);
		expect(sameProposal(dorji, { ...dorji, origin: ['bo'] })).toBe(false);
		expect(sameProposal(dorji, { ...dorji, bearers: 1 })).toBe(false);
		expect(sameProposal(mongol, { ...mongol, code: 'CN' })).toBe(false);
	});

	it('says of each list what came and went', () => {
		const d = diffProposal(river, { ...river, short: ['ОА', 'О'], names: ['aimag', 'river'] });
		expect(d.filter((f) => f.change !== 'same')).toEqual([
			{
				field: 'short',
				change: 'changed',
				before: ['ОА'],
				after: ['ОА', 'О'],
				added: ['О'],
				removed: []
			},
			{
				field: 'names',
				change: 'changed',
				before: ['aimag', 'soum', 'river'],
				after: ['aimag', 'river'],
				added: [],
				removed: ['soum']
			}
		]);
		const gone = diffProposal(dorji, { ...dorji, origin: undefined, bearers: 12 });
		expect(gone.filter((f) => f.change !== 'same')).toEqual([
			{
				field: 'origin',
				change: 'removed',
				before: ['bo', 'sa'],
				after: [],
				added: [],
				removed: ['bo', 'sa']
			},
			{ field: 'bearers', change: 'changed', before: 11_875, after: 12 }
		]);
	});

	it('leaves what no form shows as the entry has it', () => {
		const old = { ...river, within: { river: [1] }, variantOf: undefined, cyrillic: ['Орхон'] };
		expect(keepUnshown(old, river)).toEqual({ ...river, cyrillic: ['Орхон'] });
		expect(Object.keys(keepUnshown(old, river))).toEqual(Object.keys(river));
	});

	it('leaves an entry of one place out of the places it lies in', () => {
		const both = { ...river, id: 7, names: ['aimag', 'soum'] as Names[], within: { soum: [3, 7] } };
		const { id, ...proposal } = both;
		expect(keepUnshown({ ...proposal, names: ['aimag'] }, both)).toEqual(proposal);
		const soum = { ...proposal, names: ['soum'] as Names[] };
		expect(keepUnshown(soum, both)).toEqual({ ...soum, within: { soum: [3] } });
		expect(keepUnshown(soum, { ...both, within: { soum: [id] } }).within).toBeUndefined();
	});
});

describe('a split', () => {
	it('gives the new entry what the name names, and leaves the rest of it where it was', () => {
		const pick = { move: ['Орхон гол'], moveMisspellings: [], kind: 'word', pos: [] } as const;
		const { keep, into } = splitParts(river, pick);
		expect(keep).toEqual({ ...river, cyrillic: ['Орхон'] });
		expect(into).toEqual({
			lang: 'mn',
			bichig: river.bichig,
			roman: 'orqun',
			cyrillic: ['Орхон гол'],
			kind: 'name',
			names: river.names,
			within: river.within
		});
		const two = { ...dorji, cyrillic: ['Дорж', 'Доржи'] };
		expect(splitParts(two, { ...pick, move: ['Доржи'] }).into).toEqual({
			...dorji,
			cyrillic: ['Доржи'],
			bearers: undefined
		});
		const both = { ...mongol, cyrillic: ['Монгол', 'Монгол Улс'] };
		expect(splitParts(both, { ...pick, move: ['Монгол Улс'] }).into.code).toBe('MN');
	});

	it('moves what is picked to the new entry and keeps the rest', () => {
		const { keep, into } = splitParts(word, {
			move: ['авдаггүй'],
			moveMisspellings: [toScript('abtaγ')],
			kind: 'form',
			pos: ['verb']
		});
		expect(keep.cyrillic).toEqual(['авдаг', 'авдагаас']);
		expect(keep.misspellings).toBeUndefined();
		expect(into).toEqual({
			lang: 'mn',
			bichig: word.bichig,
			roman: 'abdaγ',
			cyrillic: ['авдаггүй'],
			kind: 'form',
			pos: ['verb'],
			misspellings: word.misspellings
		});
	});
});
