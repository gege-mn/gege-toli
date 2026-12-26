import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toScript } from '#lib/bichig/roman.ts';
import type { Suggestion } from '#lib/server/suggest.ts';
import { readingsOf, spellingsIn } from './spell.ts';

const script = (roman: string) => {
	const text = toScript(roman);
	if (!text) throw new Error(roman);
	return text;
};
const found = (roman: string, cyrillic: string, names?: Suggestion['names']) =>
	({ bichig: script(roman), cyrillic, names }) as Suggestion;

const BATU = script('batu');
const BAT_ERDENE = script('batu-erdeni');

describe('how the dictionary spells a name', () => {
	it('is as it spells the people of that name, each spelling once, in its order', () => {
		const items = [
			found('bata', 'бат'),
			found('batu', 'Бат', ['person']),
			found('batu', 'Бат', ['person']),
			found('badu', 'Бат', ['person', 'soum']),
			found('batu qan', 'Бат хаан', ['person']),
			found('bada', 'Бат', ['soum'])
		];
		expect(spellingsIn(items, 'бат')).toEqual([BATU, script('badu')]);
	});

	it('is found however the name was typed', () => {
		const items = [found('batu-erdeni', 'Бат-Эрдэнэ', ['person'])];
		for (const typed of ['бат-эрдэнэ', ' БАТ - ЭРДЭНЭ ', 'Бат\u2011Эрдэнэ'])
			expect(spellingsIn(items, typed), typed).toEqual([BAT_ERDENE]);
		expect(spellingsIn(items, 'бат эрдэнэ')).toEqual([]);
	});
});

describe('the readings of a name', () => {
	const asked = vi.fn<typeof fetch>();
	const answer = (...items: Suggestion[]) => asked.mockResolvedValue(Response.json({ items }));
	beforeEach(() => vi.stubGlobal('fetch', asked));
	afterEach(() => {
		vi.unstubAllGlobals();
		asked.mockReset();
	});

	it('are the dictionary’s, where it has the name', async () => {
		answer(found('batu-erdeni', 'Бат-Эрдэнэ', ['person']));
		expect(await readingsOf(' Бат - эрдэнэ')).toEqual([{ script: BAT_ERDENE, known: true }]);
		expect(asked.mock.calls[0][0]).toBe(`/api/suggest?q=${encodeURIComponent('бат-эрдэнэ')}`);
	});

	it('are guesses, and said to be, where it has not, or does not answer', async () => {
		const guesses = async () => {
			const readings = await readingsOf('Бат');
			expect(readings.length).toBeGreaterThan(0);
			expect(readings.every(({ known }) => !known)).toBe(true);
			return readings.map((reading) => reading.script);
		};
		answer(found('batu', 'Батаа', ['person']), found('batu', 'бат'));
		const lacking = await guesses();
		expect(lacking).toContain(BATU);
		asked.mockResolvedValue(new Response('busy', { status: 429 }));
		expect(await guesses()).toEqual(lacking);
		asked.mockRejectedValue(new TypeError('no network'));
		expect(await guesses()).toEqual(lacking);
	});

	it('are none of nothing, and none of what is no name', async () => {
		answer();
		expect(await readingsOf('  ')).toEqual([]);
		expect(asked).not.toHaveBeenCalled();
		expect(await readingsOf('123')).toEqual([]);
	});

	it('leave out what cannot be one part of a name', async () => {
		answer(found('batu qan', 'Бат', ['person']), found('batu', 'Бат', ['person']));
		expect(await readingsOf('Бат')).toEqual([{ script: BATU, known: true }]);
	});

	it('are not guessed for a name that is no longer asked for', async () => {
		const gone = new AbortController();
		asked.mockImplementation(() => {
			gone.abort();
			return Promise.reject(new DOMException('gone', 'AbortError'));
		});
		await expect(readingsOf('Бат', gone.signal)).rejects.toThrow('gone');
	});
});
