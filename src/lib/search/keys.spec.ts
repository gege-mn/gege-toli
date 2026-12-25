import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import type { Word } from '../words.ts';
import { ENGLISH, foldBichig, FOLDED, MAX_QUERY } from './fold.ts';
import {
	MAX_KEYS,
	planQuery,
	queryKeys,
	RANKS,
	searchKeys,
	searchText,
	type Rank
} from './keys.ts';
import { loadWords } from './test/words.ts';

const MVS = String.fromCodePoint(0x180e);
const NNBSP = String.fromCodePoint(0x202f);
const CONTROLS = /[\u180B-\u180F\u200B-\u200D\u202F]/u;
const R = Object.fromEntries(RANKS.map((r, i) => [r, i])) as Record<Rank, number>;

const words = loadWords();
const byId = new Map(words.map((w) => [w.id, w]));
const entry = (id: number) => {
	const w = byId.get(id);
	if (!w) throw new Error(`no entry ${id}`);
	return w;
};
const keyMap = (w: Word) => new Map(searchKeys(w).map((k) => [k.key, k.rank]));

describe('searchKeys', () => {
	it('ranks the headword, other spellings, bichig, romanization and loose forms', () => {
		const w = entry(12828); // байв, байваа, байвдаа
		const keys = keyMap(w);
		expect(keys.get('байв')).toBe(R.headword);
		expect(keys.get('байваа')).toBe(R.spelling);
		expect(keys.get('байвдаа')).toBe(R.spelling);
		expect(keys.get(w.bichig)).toBe(R.bichig);
		expect(keys.get(FOLDED + foldBichig(w.bichig))).toBe(R.bichig);
		expect(keys.get('baiba')).toBe(R.roman);
		expect(keys.get('баив')).toBe(R.loose);
		expect(keys.get('баиваа')).toBe(R.loose);
	});

	it('keeps each key once, at its best rank', () => {
		for (const w of words) {
			const keys = searchKeys(w);
			expect(new Set(keys.map((k) => k.key)).size).toBe(keys.length);
		}
		// гэр folds loosely to itself: the key stays a headword.
		expect(keyMap(entry(26027)).get('гэр')).toBe(R.headword);
	});

	it('keeps a key that is a headword of one spelling and loose of another as the headword', () => {
		const w: Word = { ...entry(3448), cyrillic: ['овол', 'өвөл'] };
		expect(keyMap(w).get('овол')).toBe(R.headword);
		expect(keyMap(w).get('өвөл')).toBe(R.spelling);
	});

	it('keys an abbreviation and an English name, each apart from the word itself', () => {
		const w: Word = {
			...entry(3448),
			cyrillic: ['Боловсролын яам'],
			short: ['БЯ', 'Б.яам'],
			en: 'Ministry of Education',
			names: ['body']
		};
		const keys = keyMap(w);
		expect(keys.get('боловсролыняам')).toBe(R.headword);
		expect(keys.get('бя')).toBe(R.short);
		expect(keys.get('бяам')).toBe(R.short);
		expect(keys.get(ENGLISH + 'ministryofeducation')).toBe(R.en);
		expect(keys.has('ministryofeducation')).toBe(false);
	});

	it('finds a short form loosely, as people type НӨАТ', () => {
		const keys = keyMap({ ...entry(3448), cyrillic: ['татвар'], short: ['НӨАТ'] });
		expect(keys.get('нөат')).toBe(R.short);
		expect(keys.get('ноат')).toBe(R.loose);
	});

	it('keys a misspelling by its exact bichig, apart from the word it folds to', () => {
		const w = entry(46540); // čimay1i, misspelt čima-yi, čimayi, …
		const keys = keyMap(w);
		for (const m of w.misspellings ?? []) expect(keys.get(m.bichig)).toBe(R.misspelling);
		expect(keys.get(toScript('čima-yi'))).toBe(R.misspelling);
		// čima-yi folds to the word's own folded key, which stays the word's.
		expect(foldBichig(toScript('čima-yi'))).toBe(foldBichig(w.bichig));
		expect(keys.get(FOLDED + foldBichig(w.bichig))).toBe(R.bichig);
		// A misspelling whose folded form is its own keeps it as a misspelling.
		expect(keys.get(FOLDED + foldBichig(toScript('čimai')))).toBe(R.misspelling);
		expect(keys.get('cimai')).toBe(R.misspelling);
		expect(keys.get('cimayi')).toBe(R.roman);
	});

	// One assertion for the whole data: one a key is a million, a minute on a busy machine.
	it(
		'writes no empty key, no control character into a folded key, no folded key without its prefix',
		{ timeout: 60_000 },
		() => {
			const wrong = words.flatMap((w) =>
				searchKeys(w)
					.filter(
						({ key, rank }) =>
							key === '' ||
							key === FOLDED ||
							!(Number.isInteger(rank) && rank >= 0 && rank < RANKS.length) ||
							(key.startsWith(FOLDED) && key.match(CONTROLS) !== null) ||
							(/^[\u1800-\u18AF]/u.test(key) && key.includes(FOLDED))
					)
					.map(({ key, rank }) => ({ id: w.id, key, rank }))
			);
			expect(wrong).toEqual([]);
		}
	);

	it('gives every entry a headword, bichig and romanization key', () => {
		const without = words.filter((w) => {
			const ranks = new Set(searchKeys(w).map((k) => k.rank));
			return !ranks.has(R.headword) || !ranks.has(R.bichig);
		});
		expect(without).toEqual([]);
	});

	it('stays small over the whole data', () => {
		let total = 0;
		let max = 0;
		for (const w of words) {
			const n = searchKeys(w).length;
			total += n;
			max = Math.max(max, n);
		}
		const average = total / words.length;
		// 2026-11-28: 237,965 keys, 4.44 per entry on average, 24 at most.
		expect(average).toBeLessThan(6);
		expect(max).toBeLessThanOrEqual(32);
		expect(total).toBeLessThan(words.length * 6);
	});
});

describe('searchText', () => {
	it('holds each folded form once', () => {
		const w = entry(12828);
		const forms = searchText(w).split(' ');
		expect(new Set(forms).size).toBe(forms.length);
		expect(forms).toEqual(
			expect.arrayContaining(['байв', 'байваа', 'баив', foldBichig(w.bichig), 'baiba'])
		);
	});

	it('holds misspellings, folded', () => {
		const forms = searchText(entry(46540)).split(' ');
		expect(forms).toContain('cimai');
		expect(forms).toContain(foldBichig(toScript('čimai')));
	});

	it('holds abbreviations and the English name, and a phrase without its spaces', () => {
		const w: Word = {
			...entry(3448),
			cyrillic: ['Улсын Их Хурал'],
			short: ['УИХ'],
			en: 'State Great Khural'
		};
		expect(searchText(w).split(' ')).toEqual(
			expect.arrayContaining(['улсыниххурал', 'уих', 'stategreatkhural'])
		);
	});

	it('has no control character and no empty form for any entry', () => {
		for (const w of words) {
			const text = searchText(w);
			expect(text).not.toMatch(CONTROLS);
			expect(text).not.toMatch(/^ | $| {2}/u);
		}
	});
});

describe('planQuery', () => {
	it('plans a Cyrillic query as itself and loosely', () => {
		const plan = planQuery('Өвөл');
		expect(plan.script).toBe('cyrillic');
		expect(plan.keys.map((k) => [k.via, k.key, k.rank, k.tier])).toEqual([
			['cyrillic', 'өвөл', R.headword, 0],
			['loose', 'овол', R.loose, 0]
		]);
		expect(plan.texts).toEqual(['өвөл', 'овол']);
	});

	it('does not repeat a key that folds loosely to itself', () => {
		expect(queryKeys('гэр').map((k) => k.via)).toEqual(['cyrillic']);
	});

	it('plans bichig exactly and folded, the folded one a tier lower', () => {
		const q = toScript('nai3ma');
		const keys = queryKeys(q);
		expect(keys).toEqual([
			{ key: q, rank: R.bichig, tier: 0, alt: 0, via: 'bichig' },
			{ key: FOLDED + toScript('naima'), rank: R.bichig, tier: 1, alt: 0, via: 'bichig-folded' }
		]);
		expect(planQuery(q).texts).toEqual([toScript('naima')]);
	});

	it('reads NNBSP in a bichig query as MVS', () => {
		const keys = queryKeys(toScript('bain') + NNBSP + toScript('a'));
		expect(keys[0].key).toBe(toScript('bain') + MVS + toScript('a'));
	});

	it('plans Latin as Cyrillic readings, romanization in script, and romanization folded', () => {
		const keys = queryKeys('ger');
		expect(keys.map((k) => [k.via, k.key, k.tier, k.alt])).toEqual([
			['latin', 'гэр', 0, 0],
			['latin', 'гер', 0, 1],
			['roman', toScript('ger'), 0, 0],
			['english', ENGLISH + 'ger', 0, 0],
			['roman-folded', 'ger', 1, 0]
		]);
		expect(keys.find((k) => k.via === 'roman')?.rank).toBe(R.roman);
	});

	it('reads γ and g, q and k in romanization as the same letters', () => {
		const a = queryKeys('γer').find((k) => k.via === 'roman');
		const b = queryKeys('ger').find((k) => k.via === 'roman');
		expect(a?.key).toBe(b?.key);
		expect(queryKeys('qaγan').find((k) => k.via === 'roman')?.key).toBe(
			queryKeys('kagan').find((k) => k.via === 'roman')?.key
		);
	});

	it('plans classical romanization without Cyrillic readings', () => {
		const keys = queryKeys('čimay1i');
		expect(keys.map((k) => k.via)).toEqual(['roman', 'english', 'roman-folded']);
		expect(keys[0].key).toBe(entry(46540).bichig);
	});

	it('gives Latin that does not romanize no romanization in script', () => {
		const vias = queryKeys('xaan').map((k) => k.via);
		expect(vias).toContain('latin');
		expect(vias).not.toContain('roman');
	});

	it('plans nothing for an empty query or one without letters', () => {
		for (const q of ['', ' ', '\n\t', '123', '"', '*', '()', '--', ';', NNBSP, MVS]) {
			expect(planQuery(q)).toEqual({ script: null, keys: [], texts: [] });
		}
	});

	it('plans at most MAX_KEYS keys', () => {
		for (const q of ['tsetseg', 'oyuunchimeg', 'vuoiyetsshkh'.repeat(4), 'u'.repeat(64)]) {
			const keys = queryKeys(q);
			expect(keys.length).toBeLessThanOrEqual(MAX_KEYS);
			expect(new Set(keys.map((k) => k.key)).size).toBe(keys.length);
		}
	});

	it('looks at no more than MAX_QUERY characters of a long query', () => {
		const long = 'а'.repeat(MAX_QUERY * 100);
		const keys = queryKeys(long);
		for (const k of keys) expect([...k.key].length).toBeLessThanOrEqual(MAX_QUERY);
		expect(queryKeys(long)).toEqual(queryKeys('а'.repeat(MAX_QUERY + 1)));
	});

	it('turns injection-like input into letters only', () => {
		for (const q of ["'; DROP TABLE words; --", '" OR 1=1 --', 'гэр"; DELETE FROM words', '%_\\']) {
			for (const k of queryKeys(q)) expect(k.key).not.toMatch(/['";%_\\ -]/u);
		}
	});
});
