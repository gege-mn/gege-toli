import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { toScript } from '../bichig/roman.ts';
import type { Definition } from '../definitions.ts';
import type { Word } from '../words.ts';
import { entriesOfPhrases, insideOf, likeness, stemsOf } from './phrases.ts';
import { freshDb } from './test/db.ts';
import { madeUp, putDefinitions, putWords } from './test/words.ts';

const review = { by: 1, date: '2026-11-28', basis: 'reviewed' } as const;
const phrase = (id: number, roman: string, cyrillic: string, over: Partial<Word> = {}) =>
	madeUp(id, roman, { cyrillic: [cyrillic], kind: 'phrase', ...over });
const WORDS: Word[] = [
	madeUp(1, 'qar-a', { cyrillic: ['хар'] }),
	madeUp(2, 'qar-a', { cyrillic: ['харах', 'хар'] }),
	madeUp(3, 'qar-a', { cyrillic: ['Хар'], names: ['person'] }),
	madeUp(4, 'čai', { cyrillic: ['цай'] }),
	phrase(5, 'qar-a čai', 'хар цай'),
	phrase(6, 'qar-a čai', 'хар цай', { status: 'rejected', reviews: [review] }),
	madeUp(7, 'qar-a čai', { cyrillic: ['Хар Цай'], names: ['mountain'] }),
	phrase(8, 'qar-a ner-e', 'хар нэр'),
	phrase(9, 'qaračai', 'харцай'),
	madeUp(10, 'qan', { cyrillic: ['хан'] }),
	madeUp(11, 'qan-a', { cyrillic: ['хана'] }),
	phrase(12, 'qan-a-yin čaγasu', 'ханын цаас'),
	madeUp(13, 'čaγasun', { cyrillic: ['цаас'] }),
	madeUp(14, 'imaγan', { cyrillic: ['ямаан'] }),
	madeUp(15, 'imaγ-a', { cyrillic: ['ямаа'] }),
	madeUp(16, 'elberil ügei', { cyrillic: ['элбэрэлгүй'] }),
	madeUp(17, 'elberil', { cyrillic: ['элбэрэл'] }),
	madeUp(18, 'ügei', { cyrillic: ['үгүй'] }),
	phrase(19, 'imaγan-du čai, čai', 'ямаанд цай, цай')
];
const DEFINITIONS: Definition[] = [
	{
		n: 1,
		cyrillic: ['хар'],
		words: [1],
		senses: [
			{
				text: 'нүүрсний өнгө',
				phrases: [{ text: 'хар нэр' }, { text: 'Хар цай', meaning: 'сүүгүй цай' }]
			}
		]
	},
	{ n: 2, cyrillic: ['ямаа'], words: [15], senses: [{ text: 'таван хошуу малын нэг' }] },
	{ n: 3, cyrillic: ['хар нэр'], words: [8], senses: [{ text: 'муу нэр' }] }
];

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, WORDS);
	await putDefinitions(db, DEFINITIONS);
});
afterAll(() => dispose());

const word = (id: number) => WORDS.find((w) => w.id === id)!;

describe('entriesOfPhrases', () => {
	it('finds the entry a phrase has of its own, an ordinary one before a name', async () => {
		const bichig = word(5).bichig;
		expect(await entriesOfPhrases(db, ['Хар цай', 'хар нэр', 'хар үг'], 1)).toEqual({
			'Хар цай': { id: 5, bichig },
			'хар нэр': { id: 8, bichig: word(8).bichig }
		});
		expect(await entriesOfPhrases(db, ['хар цай'], 5)).toEqual({ 'хар цай': { id: 7, bichig } });
		expect(await entriesOfPhrases(db, [], 1)).toEqual({});
	});
});

describe('stemsOf and likeness', () => {
	it('take the endings of a word off, not the a or e that is its own', () => {
		const stems = (roman: string) => stemsOf(toScript(roman));
		expect(stems('qan-a')).toEqual(['qan-a', 'qanan'].map(toScript));
		expect(stems('qan-a-yin')).toContain(toScript('qan-a'));
		expect(stems('qan-a-yin')).not.toContain(toScript('qan'));
		expect(stems('gesigüd-tü-ben')).toEqual(
			expect.arrayContaining(['gesigüd-tü', 'gesigüd'].map(toScript))
		);
	});

	it('know a word with a final n without it, and one without it with it', () => {
		const stems = (roman: string) => stemsOf(toScript(roman));
		expect(stems('usu')).toEqual(['usu', 'usun'].map(toScript));
		expect(stems('modun')).toEqual(['modun', 'modu'].map(toScript));
		expect(stems('imaγan-du')).toEqual(expect.arrayContaining(['imaγan', 'imaγ-a'].map(toScript)));
	});

	it('know a word by its Cyrillic, whatever the ending did to it', () => {
		expect(likeness('хар', 'хар')).toBe(3);
		expect(likeness('далай', 'далайн')).toBe(2);
		expect(['хана', 'морь', 'утас'].map((form) => likeness(form, 'ханын'))).toEqual([1, 0, 0]);
		expect(likeness('морь', 'морины')).toBe(1);
		expect(likeness('утас', 'утсан')).toBe(1);
		expect(likeness('ус', 'усны')).toBe(2);
		expect(likeness('үгүй', 'элбэрэлгүй')).toBe(0);
	});
});

describe('insideOf', () => {
	const inside = async (id: number, defined = false) => {
		const { parts, said } = await insideOf(db, word(id), defined);
		return { parts: parts.map((w) => w.id), said };
	};

	it('gives the words of a phrase in their order, with what each means', async () => {
		const { parts } = await insideOf(db, word(5), false);
		expect(parts.map(({ id, gist }) => [id, gist])).toEqual([
			[1, 'нүүрсний өнгө'],
			[4, undefined]
		]);
		expect((await inside(12)).parts).toEqual([11, 13]);
		// ямаанд is a form of ямаа, which is defined, and of ямаан; цай stands once.
		expect((await inside(19)).parts).toEqual([15, 4]);
		expect((await inside(16)).parts).toEqual([17]);
	});

	it('says what a word of it says the whole means, unless it has a definition', async () => {
		const { said } = await inside(5);
		expect(said).toMatchObject({ by: { id: 1 }, phrase: { meaning: 'сүүгүй цай' } });
		expect((await inside(5, true)).said).toBeNull();
		// A phrase without a meaning says nothing.
		expect((await inside(8)).said).toBeNull();
	});

	it('takes neither a word, nor a name, nor a wrong spelling apart', async () => {
		for (const id of [1, 6, 7, 9]) expect(await inside(id)).toEqual({ parts: [], said: null });
	});
});
