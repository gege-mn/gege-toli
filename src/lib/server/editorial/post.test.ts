import { describe, expect, it } from 'vitest';
import { toScript } from '../../bichig/roman.ts';
import type { Proposal } from '../../editorial/diff.ts';
import { postedPoses, proposalOfPost, readWordPost } from './post.ts';

function posted(fields: readonly (readonly [string, string])[]) {
	const data = new FormData();
	for (const [name, value] of fields) data.append(name, value);
	return data;
}

const WORD = [
	['roman', 'emün-e'],
	['cyrillic', 'өмнө'],
	['kind', 'word'],
	['evidence', 'Ном']
] as const;

describe('the parts of speech as posted', () => {
	it('are read in their order, each once, an empty field left out', () => {
		const data = posted([...WORD, ['pos', 'noun'], ['pos2', ''], ['pos3', 'postposition']]);
		expect(readWordPost(data)).toMatchObject({
			form: { kind: 'word', pos: ['noun', 'postposition'] },
			errors: {}
		});
		expect(
			postedPoses(
				posted([
					['pos', 'verb'],
					['pos2', 'verb'],
					['pos3', 'noun']
				])
			)
		).toEqual(['verb', 'noun']);
	});

	it('are refused at their field when one is none', () => {
		const data = posted([...WORD, ['pos', 'noun'], ['pos2', 'swamp']]);
		expect(readWordPost(data)).toMatchObject({
			form: { pos: ['noun'] },
			errors: { pos: 'choose' }
		});
	});
});

describe('the kind as posted', () => {
	it('of a name needs what it names', () => {
		const name = posted(WORD);
		name.set('kind', 'name');
		expect(readWordPost(name).errors).toEqual({ names: 'choose' });
		name.append('names', 'river');
		expect(readWordPost(name)).toMatchObject({ form: { names: 'river' }, errors: {} });
	});
});

describe('the word form as posted', () => {
	it('asks where it was seen written of a suggestion only', () => {
		const data = posted(WORD);
		data.delete('evidence');
		expect(readWordPost(data).errors).toEqual({ evidence: 'required' });
		expect(readWordPost(data, { suggested: false }).errors).toEqual({});
	});

	it('spells the bichig from the romanization where no script is posted', () => {
		const read = (roman: string) =>
			readWordPost(
				posted([
					['roman', roman],
					['cyrillic', 'Уул'],
					['cyrillic', ' '],
					['cyrillic', 'уулын'],
					['kind', 'word'],
					['misspellingRoman', 'aqula']
				]),
				{ suggested: false }
			);
		const { form, errors } = read(' aγula ');
		expect(errors).toEqual({});
		expect(proposalOfPost(form, null)).toMatchObject({
			bichig: toScript('aγula'),
			cyrillic: ['уул', 'уулын'],
			misspellings: [{ roman: 'aqula', bichig: toScript('aqula') }]
		});
		expect(read('aγulα')).toMatchObject({
			form: { bichig: '', roman: 'aγulα' },
			errors: { bichig: 'unreadable' }
		});
		expect(read('').errors).toEqual({ bichig: 'required' });
	});

	it('keeps a name’s capitals and commas, its abbreviations and its English name', () => {
		const { form } = readWordPost(
			posted([
				['roman', 'orqun'],
				['cyrillic', 'Хөдөлмөр,  нийгмийн хамгааллын яам'],
				['kind', 'name'],
				['names', 'body'],
				['short', 'ХНХЯ'],
				['short', ''],
				['en', " Ministry of Labour and Citizens' Protection "]
			]),
			{ suggested: false }
		);
		expect(proposalOfPost(form, null)).toMatchObject({
			kind: 'name',
			cyrillic: ['Хөдөлмөр, нийгмийн хамгааллын яам'],
			names: ['body'],
			short: ['ХНХЯ'],
			en: 'Ministry of Labour and Citizens’ Protection'
		});
	});

	it('tells a field the form does not have from one left empty', () => {
		const base: Proposal = {
			lang: 'mn',
			bichig: toScript('orqun'),
			roman: 'orqun',
			cyrillic: ['Орхон'],
			kind: 'name',
			names: ['river'],
			short: ['ОА'],
			en: 'Orkhon'
		};
		const shown = [
			['roman', 'orqun'],
			['cyrillic', 'Орхон'],
			['kind', 'name']
		] as const;
		const without = readWordPost(posted([...shown, ['names', 'river']]), { suggested: false });
		expect(proposalOfPost(without.form, base)).toEqual(base);
		const empty = readWordPost(posted([...shown, ['names', 'river'], ['short', ''], ['en', ' ']]), {
			suggested: false
		});
		const now = proposalOfPost(empty.form, base);
		expect([now.short, now.en]).toEqual([undefined, undefined]);
	});
});
