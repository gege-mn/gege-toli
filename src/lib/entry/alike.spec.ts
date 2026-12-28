import { beforeEach, expect, it } from 'vitest';
import { inLocale } from '#lib/testing/render.ts';
import type { LookAlike } from '#lib/ui/entry.ts';
import { toldApart } from './alike.ts';

const word = (id: number, over: Partial<LookAlike> = {}): LookAlike => ({
	id,
	bichig: '\u182C\u1820\u1837',
	roman: 'qar',
	cyrillic: ['хар'],
	kind: 'word',
	status: 'unchecked',
	...over
});
// As the dictionary has them: 19786, 19787, 108121 and 132610.
const GIST = 'цагааны эсрэг, хөө, нүүрсний өнгө';
const HAR = [
	word(1, { roman: 'qar-a', pos: ['adjective'], gist: GIST, status: 'checked' }),
	word(2, { roman: 'qara', pos: ['adjective'], gist: GIST }),
	word(3),
	word(4, { cyrillic: ['Хар'], kind: 'name', names: ['person'] })
];
const captions = (words: readonly LookAlike[]) => toldApart(words).map(({ caption }) => caption);

beforeEach(() => inLocale('mn-MN'));

it('calls each word what no other is, and two that are the same by what is left', () => {
	expect(captions(HAR)).toEqual(['тэмдэг нэр', 'шалгаагүй', 'qar', 'хүний нэр']);
	expect(toldApart(HAR).map(({ lang }) => lang)).toEqual([
		'mn-Cyrl',
		'mn-Cyrl',
		'mn-Latn',
		'mn-Cyrl'
	]);
});

it('gives a word one place and one caption, whichever page it is on', () => {
	expect(toldApart([HAR[3], HAR[1], HAR[0], HAR[2]])).toEqual(toldApart(HAR));
});

it('tells words of another Cyrillic by that, and of one kind by what they mean', () => {
	expect(captions([word(1), word(2, { cyrillic: ['харь'] })])).toEqual(['хар', 'харь']);
	const noun = { pos: ['noun' as const] };
	expect(
		captions([word(1, { ...noun, gist: 'төмөр, болд' }), word(2, { ...noun, gist: 'хагарал' })])
	).toEqual(['төмөр', 'хагарал']);
});

it('has a caption for each, even of words that differ in nothing', () => {
	expect(captions([word(1), word(2), word(3), word(4)])).toEqual(['qar', '№ 2', '№ 3', '№ 4']);
});

it('calls a word unchecked only beside one that is not, and a person’s name never', () => {
	const checked = word(1, { roman: 'qar-a', status: 'checked' });
	expect(captions([checked, word(2), word(3)])).toEqual(['qar-a', 'шалгаагүй', 'qar']);
	const name = { cyrillic: ['Абу'], kind: 'name' as const, names: ['person' as const] };
	expect(
		captions([word(1, { ...name, roman: 'abu' }), word(2, { ...name, roman: 'abw' })])
	).toEqual(['хүний нэр', 'abw']);
	expect(
		captions([word(1, { ...name, status: 'checked' }), word(2, { ...name, roman: 'abw' })])
	).toEqual(['хүний нэр', 'abw']);
});

it('speaks the page’s language, and Cyrillic on the bichig site', () => {
	inLocale('en');
	expect(captions(HAR)).toEqual(['adjective', 'unchecked', 'qar', 'personal name']);
	inLocale('mn-Mong');
	expect(captions(HAR)).toEqual(['тэмдэг нэр', 'шалгаагүй', 'qar', 'хүний нэр']);
});
