import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Definition, Sense } from '../definitions.ts';
import type { Word } from '../words.ts';
import { insertRows } from './db.ts';
import { freshDb } from './test/db.ts';
import { clear, madeUp, putDefinitions, putWords } from './test/words.ts';
import { dayWords, wordOfDay } from './today.ts';

const review = { by: 1, date: '2026-11-28', basis: 'reviewed' } as const;
const defined = (n: number, sense: Sense, words = [n]): Definition => ({
	n,
	cyrillic: ['уул'],
	words,
	senses: [sense]
});
const TEXT = 'газрын гадаргаас өндөрт өргөгдсөн газар';
const GOOD: Sense = { text: TEXT, examples: ['уулын бэл'] };
const chosen = (word: Partial<Word>, sense: Sense) =>
	dayWords([madeUp(1, 'aγula', word)], new Map([[1, [defined(1, sense)]]])).length === 1;

describe('dayWords', () => {
	it('takes an ordinary single word that a line defines', () => {
		expect(chosen({}, GOOD)).toBe(true);
		expect(chosen({}, { ...GOOD, tags: ['ургамал'] })).toBe(true);
		expect(chosen({ status: 'checked', reviews: [review] }, GOOD)).toBe(true);
	});

	it.each<[string, Partial<Word>]>([
		['a name', { names: ['mountain'] }],
		['a phrase', { cyrillic: ['хад уул'] }],
		['a form of a word', { kind: 'form' }],
		['another spelling of a word', { variantOf: 9 }],
		['a rejected spelling', { status: 'rejected', reviews: [review] }]
	])('leaves out %s', (_, word) => expect(chosen(word, GOOD)).toBe(false));

	it.each<[string, Partial<Sense>]>([
		['short', { text: 'өндөр газар' }],
		['long', { text: `${TEXT}; `.repeat(4) }],
		['without an example', { examples: undefined }],
		['of an old word', { tags: ['хуучирсан'] }],
		['of a word for mocking', { tags: ['ургамал', 'шоодсон'] }],
		['that tells the word by itself', { text: 'хад чулуутай уулархаг газар' }],
		['that names a form of another word', { text: 'авирахын үйлдүүлэх хэв, авируулах' }],
		['that names what another word does', { text: 'аадгар юмны үргэлжлэн хөдлөх' }],
		['that names its opposite', { text: 'тал хөндий гэдгийн эсрэг утга' }],
		['that sends the reader on', { text: 'өндөр газрыг үзнэ үү' }]
	])('leaves out a word whose first sense is one %s', (_, sense) =>
		expect(chosen({}, { ...GOOD, ...sense })).toBe(false)
	);

	it('leaves out a word told by the one it is made from', () => {
		const told = (cyrillic: string, text: string) =>
			chosen({ cyrillic: [cyrillic] }, { ...GOOD, text });
		expect(told('солиутах', 'солиу байдалтай болох')).toBe(false);
		expect(told('сулдах', 'хэтэрхий сул болох нь')).toBe(false);
		expect(told('нуур', 'байгальд тогтсон усны нэг')).toBe(true);
	});

	it('takes confirmed words alone once there are enough of them', () => {
		const words = Array.from({ length: 1100 }, (_, i) =>
			madeUp(i + 1, 'aγula', i < 1050 ? { status: 'checked', reviews: [review] } : {})
		);
		const definitions = new Map(words.map((w) => [w.id, [defined(w.id, GOOD)]]));
		const confirmed = dayWords(words, definitions);
		expect(confirmed).toHaveLength(1050);
		expect(Math.max(...confirmed)).toBe(1050);
		expect(confirmed.slice(0, 5)).not.toEqual([1, 2, 3, 4, 5]);
		expect(dayWords(words, definitions)).toEqual(confirmed);
		expect(dayWords(words.slice(200), definitions)).toHaveLength(900);
	});
});

describe('wordOfDay', () => {
	let db: D1Database;
	let dispose: () => Promise<void>;
	beforeAll(async () => ({ db, dispose } = await freshDb()));
	afterAll(() => dispose());
	beforeEach(async () => {
		await clear(db);
		await putWords(
			db,
			Array.from({ length: 24 }, (_, i) => madeUp(i + 1, 'aγula'))
		);
		await putDefinitions(
			db,
			Array.from({ length: 24 }, (_, i) => defined(i + 1, GOOD))
		);
		await db.batch(
			insertRows(
				db,
				'day_words',
				['n', 'word_id'],
				Array.from({ length: 24 }, (_, i) => [i, 24 - i])
			)
		);
	});
	const days = async (count: number) => {
		const out: (number | undefined)[] = [];
		for (let i = 0; i < count; i++) {
			const day = new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10);
			out.push((await wordOfDay(db, day))?.id);
		}
		return out;
	};

	it('is another word each day until the list is through, then begins again', async () => {
		const month = await days(26);
		expect(new Set(month.slice(0, 24)).size).toBe(24);
		expect(month.slice(24)).toEqual(month.slice(0, 2));
		expect((await wordOfDay(db, '2026-12-24'))?.id).toBe(month[0]);
	});

	it('gives the day of a word rejected since to one far from it', async () => {
		const before = await days(4);
		await db.prepare("UPDATE words SET status = 'rejected' WHERE id = ?").bind(before[1]).run();
		const after = await days(4);
		expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]]);
		expect(before).not.toContain(after[1]);
	});

	it('gives the day of a word whose meaning was taken out to one far from it', async () => {
		const before = await days(4);
		await db.prepare('DELETE FROM definitions WHERE word_id = ?').bind(before[1]).run();
		const after = await days(4);
		expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]]);
		expect(before).not.toContain(after[1]);
	});

	it('is none when there are no words for it', async () => {
		await db.prepare('DELETE FROM day_words').run();
		expect(await wordOfDay(db, '2026-12-24')).toBeNull();
	});
});
