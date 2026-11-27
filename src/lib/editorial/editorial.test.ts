import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { problemErrors, refusalErrors } from './errors.ts';
import { cleanCyrillic, formOf, proposalFrom } from './form.ts';
import { splitParts } from './split.ts';
import type { Proposal } from './diff.ts';

const word: Proposal = {
	lang: 'mn',
	bichig: toScript('abdaγ'),
	roman: 'abdaγ',
	cyrillic: ['авдаг', 'авдаггүй', 'авдагаас'],
	kind: 'form',
	misspellings: [{ bichig: toScript('abtaγ'), roman: 'abtaγ' }]
};

describe('the word form', () => {
	it('gives back the proposal it started from', () => {
		expect(proposalFrom(formOf(word))).toEqual(word);
	});

	it('drops empty rows, lowercases Cyrillic and romanizes a bichig it was not told the romanization of', () => {
		expect(cleanCyrillic('  Ийм ')).toBe('ийм');
		const p = proposalFrom({
			bichig: toScript('eimü'),
			roman: 'not this',
			cyrillic: ['ийм', ''],
			kind: 'stem',
			pos: '',
			misspellings: [{ bichig: '', roman: '' }],
			unstableN: false
		});
		expect(p).toEqual({
			lang: 'mn',
			bichig: toScript('eimü'),
			roman: 'eimü',
			cyrillic: ['ийм'],
			kind: 'stem'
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

describe('a split', () => {
	it('moves what is picked to the new entry and keeps the rest', () => {
		const { keep, into } = splitParts(word, {
			move: ['авдаггүй'],
			moveMisspellings: [toScript('abtaγ')],
			kind: 'form',
			pos: 'verb'
		});
		expect(keep.cyrillic).toEqual(['авдаг', 'авдагаас']);
		expect(keep.misspellings).toBeUndefined();
		expect(into).toEqual({
			lang: 'mn',
			bichig: word.bichig,
			roman: 'abdaγ',
			cyrillic: ['авдаггүй'],
			kind: 'form',
			pos: 'verb',
			misspellings: word.misspellings
		});
	});
});
