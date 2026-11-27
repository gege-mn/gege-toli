import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { checkWordFiles, formatWord, type Word } from './words';

const word = (over: Partial<Word> = {}): Word => ({
	id: 'aγula',
	bichig: toScript('aγula'),
	roman: 'aγula',
	cyrillic: ['уул'],
	kind: 'stem',
	status: 'unreviewed',
	...over
});
const people = new Set([1]);
const file = (...words: Word[]) => new Map([['a.jsonl', words.map(formatWord).join('\n') + '\n']]);

describe('checkWordFiles', () => {
	it('accepts a well-formed file', () => {
		expect(checkWordFiles(file(word()), people)).toEqual([]);
	});

	it('escapes invisibles and rejects them raw', () => {
		const w = word({ id: 'aγula-yin', bichig: toScript('aγula-yin'), roman: 'aγula-yin' });
		const line = formatWord(w);
		expect(line).toContain('\\u180E');
		expect(checkWordFiles(new Map([['a.jsonl', JSON.stringify(w) + '\n']]), people)).toContain(
			'a.jsonl: raw invisible character; write \\uXXXX'
		);
	});

	it('catches an id that is not the romanization of the word', () => {
		const problems = checkWordFiles(
			new Map([['a.jsonl', formatWord(word({ id: 'agula' })) + '\n']]),
			people
		);
		expect(problems.join('\n')).toMatch(/id is not the romanization/);
	});

	it('requires a review on a ruled word', () => {
		expect(checkWordFiles(file(word({ status: 'ruled' })), people)[0]).toMatch(/without review/);
	});

	it('requires the reviewer to be a contributor', () => {
		const review = { by: 2, date: '2026-11-28', basis: 'reviewed' as const };
		expect(checkWordFiles(file(word({ status: 'ruled', review })), people)).toEqual([
			'aγula: reviewed by contributor 2, who is not in contributors.jsonl'
		]);
	});
});
