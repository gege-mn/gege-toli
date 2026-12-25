import { toScript } from '@gege-mn/mongol-bichig';
import { beforeAll, describe, expect, it } from 'vitest';
import { setOf } from '../sets.ts';
import type { Word } from '../words.ts';
import { keyedForms, MAX_KEYS, planQuery, RANKS, type Rank } from './keys.ts';
import {
	decodeScore,
	DEFAULT_LIMIT,
	ftsMatch,
	ftsPhrase,
	MAX_COMPOUND,
	MAX_LIMIT,
	MAX_OFFSET,
	page,
	prefixEnd,
	searchQuery,
	SHORT_KEY,
	type Match,
	type SearchRow
} from './sql.ts';
import { SET_ORDER } from './standing.ts';
import { loadWords, searchDb, type SearchDb } from './test/words.ts';

const MVS = String.fromCodePoint(0x180e);
const NNBSP = String.fromCodePoint(0x202f);

// Queries a person might type that must never break the statement.
const NASTY = [
	"'; DROP TABLE words; --",
	'" OR 1=1 --',
	'гэр"; DELETE FROM words; --',
	"ger') UNION SELECT * FROM words --",
	'"гэр"',
	'"""',
	'NEAR(гэр баатар)',
	'NEAR("гэр" "баатар", 2)',
	'гэр NEAR баатар',
	'гэр AND баатар',
	'гэр OR баатар',
	'NOT гэр',
	'гэр*',
	'^гэр',
	'text:гэр',
	'word_id:1',
	'{text word_id}: гэр',
	'(гэр',
	'гэр)',
	'гэр + баатар',
	'-гэр',
	'%гэр%',
	'_',
	'\\',
	'\u0000гэр',
	'гэр\u0000',
	'*',
	'"*"',
	'ᠭᠡᠷ"',
	'ger"',
	`${'"'.repeat(200)}`,
	'а'.repeat(10_000),
	'ᠠ'.repeat(10_000),
	'ab'.repeat(5_000),
	'\uFFFF',
	'гэр\uFFFF',
	'\uD800',
	'😀😀😀'
];

describe('searchQuery, built', () => {
	it('is null when there is nothing to look up', () => {
		for (const q of ['', ' ', '   \n\t ', '123', '?!', '"', '*', '()', NNBSP, MVS]) {
			expect(searchQuery(q), q).toBeNull();
		}
	});

	it('puts every string in a parameter, never in the statement', () => {
		for (const q of ['гэр', 'ger', toScript('ger'), ...NASTY]) {
			const query = searchQuery(q);
			if (query === null) continue;
			for (const p of query.params) {
				if (p.length > 2) expect(query.sql.includes(p)).toBe(false);
			}
			expect(query.sql).not.toMatch(/гэр|ger|DROP|DELETE|UNION SELECT \*/u);
			expect(query.sql.split('?').length - 1).toBe(query.params.length);
		}
	});

	it('looks each key up exactly and by a range', () => {
		const query = searchQuery('гэр', { substring: false });
		expect(query?.params).toEqual(['гэр', prefixEnd('гэр')]);
		expect(query?.sql).toContain('ON s.key = q.key');
		expect(query?.sql).toContain('ON q.short = 0 AND s.key >= q.key AND s.key < q.hi');
		expect(query?.sql).not.toContain('search_keys_short');
	});

	it('stays within D1’s five terms of a compound SELECT however many keys there are', () => {
		for (const q of ['гэр', 'tsetseg', 'vuoiyetsshkh'.repeat(6), toScript('ger'), ...NASTY]) {
			const query = searchQuery(q);
			if (query === null) continue;
			expect(query.sql.split('UNION ALL').length).toBeLessThanOrEqual(MAX_COMPOUND);
		}
	});

	it('bounds a prefix with U+FFFF', () => {
		expect(prefixEnd('гэр')).toBe('гэр\uFFFF');
		expect(prefixEnd('гэр') > 'гэрээгээ').toBe(true);
		expect(prefixEnd('гэр') > 'гэр' + String.fromCodePoint(0xfffd)).toBe(true);
		expect(prefixEnd('гэр') < 'гэс').toBe(true);
	});

	it('keeps the parameters within D1’s hundred', () => {
		for (const q of ['tsetseg', 'oyuunchimeg', 'vuoiyetsshkh'.repeat(6), ...NASTY]) {
			const query = searchQuery(q);
			if (query === null) continue;
			expect(query.plan.keys.length).toBeLessThanOrEqual(MAX_KEYS);
			expect(query.params.length).toBeLessThanOrEqual(3 * MAX_KEYS + 1);
			expect(query.params.length).toBeLessThan(100);
		}
	});

	it('leaves out what the options turn off', () => {
		const exact = searchQuery('гэрээ', { prefix: false, substring: false });
		expect(exact?.sql).not.toContain('key >=');
		expect(exact?.sql).not.toContain('MATCH');
		expect(searchQuery('гэрээ', { rejected: false })?.sql).toContain('WHERE NOT (');
		expect(searchQuery('гэрээ')?.sql).not.toContain('WHERE NOT (');
	});

	it('searches substrings only from three characters', () => {
		expect(searchQuery('гэ')?.sql).not.toContain('MATCH');
		expect(searchQuery('гэр')?.sql).toContain('MATCH');
	});

	it('clamps the limit and offset', () => {
		expect(searchQuery('гэр')).toMatchObject({ limit: DEFAULT_LIMIT, offset: 0 });
		expect(searchQuery('гэр', { limit: 5, offset: 10 })).toMatchObject({ limit: 5, offset: 10 });
		expect(searchQuery('гэр', { limit: 10_000 })?.limit).toBe(MAX_LIMIT);
		expect(searchQuery('гэр', { limit: 0 })?.limit).toBe(DEFAULT_LIMIT);
		expect(searchQuery('гэр', { limit: -3 })?.limit).toBe(DEFAULT_LIMIT);
		expect(searchQuery('гэр', { limit: Number.NaN })?.limit).toBe(DEFAULT_LIMIT);
		expect(searchQuery('гэр', { limit: 7.9 })?.limit).toBe(7);
		expect(searchQuery('гэр', { offset: -1 })?.offset).toBe(0);
		expect(searchQuery('гэр', { offset: 1e9 })?.offset).toBe(MAX_OFFSET);
		expect(searchQuery('гэр', { offset: Infinity })?.offset).toBe(0);
		expect(searchQuery('гэр', { limit: 5, offset: 10 })?.sql).toContain('LIMIT 6 OFFSET 10');
	});
});

describe('ftsMatch', () => {
	it('quotes each text as a phrase and doubles its quotes', () => {
		expect(ftsPhrase('гэр')).toBe('"гэр"');
		expect(ftsPhrase('a"b')).toBe('"a""b"');
		expect(ftsPhrase('"')).toBe('""""');
		expect(ftsMatch(['гэр', 'ger'])).toBe('"гэр" OR "ger"');
		expect(ftsMatch(['NEAR(a b)'])).toBe('"NEAR(a b)"');
	});

	it('drops texts too short for trigrams, and control characters', () => {
		expect(ftsMatch(['гэ', 'ab'])).toBeNull();
		expect(ftsMatch([])).toBeNull();
		expect(ftsMatch(['гэ\u0000р'])).toBe('"гэр"');
		expect(ftsMatch(['ᠭᠡ', 'ᠭᠡᠷ'])).toBe('"ᠭᠡᠷ"');
	});
});

describe('decodeScore and page', () => {
	it('reads back the stage, rank, tier and reading', () => {
		expect(decodeScore(0)).toEqual({ stage: 'exact', rank: 'headword', tier: 0, alt: 0 });
		expect(decodeScore(1142)).toEqual({ stage: 'prefix', rank: 'roman', tier: 1, alt: 2 });
		expect(decodeScore(70)).toMatchObject({ rank: 'loose' });
		expect(decodeScore(2000)).toEqual({ stage: 'substring', rank: null, tier: 0, alt: 0 });
	});

	it('cuts the extra row and says there is more', () => {
		expect(page([1, 2, 3], 2)).toEqual({ rows: [1, 2], more: true });
		expect(page([1, 2], 2)).toEqual({ rows: [1, 2], more: false });
		expect(page([], 2)).toEqual({ rows: [], more: false });
	});
});

describe('searchQuery against the data', () => {
	let db: SearchDb;
	// People's names are most of the data, and are searched whole in search.full.spec.ts.
	const words = loadWords().filter((w) => setOf(w) !== 'people');
	const byId = new Map(words.map((w) => [w.id, w]));

	beforeAll(() => {
		db = searchDb(words);
	}, 60_000);

	const hits = (q: string, options?: Parameters<SearchDb['search']>[1]) =>
		db
			.search(q, options)
			.rows.map(({ id, score }) => ({ id, status: byId.get(id)?.status, ...decodeScore(score) }));
	const ids = (q: string, options?: Parameters<SearchDb['search']>[1]) =>
		hits(q, options).map((h) => h.id);
	const top = (q: string) => hits(q)[0] as (Match & { id: number }) | undefined;
	const rankOf = (r: Rank) => RANKS.indexOf(r);

	it('counts every entry it would list, however many pages they fill', () => {
		const count = (q: string, options?: Parameters<typeof searchQuery>[1]) => {
			const query = searchQuery(q, options);
			if (!query) return 0;
			const sets = db.db.prepare(query.countSql).all(...query.params) as { n: number }[];
			return sets.reduce((sum, { n }) => sum + n, 0);
		};
		const all = (q: string, options?: Parameters<typeof searchQuery>[1]) =>
			new Set(ids(q, { ...options, limit: MAX_LIMIT })).size;
		expect(count('сая')).toBe(all('сая'));
		expect(count('сая', { rejected: false })).toBe(all('сая', { rejected: false }));
		expect(count('гал')).toBeGreaterThan(all('гал', { limit: 10 }));
		expect(count('щщщщщ')).toBe(0);
	});

	it('finds a Cyrillic headword first', () => {
		expect(top('гэр')).toMatchObject({ id: 26027, stage: 'exact', rank: 'headword' });
		expect(top('ГЭР')).toMatchObject({ id: 26027, stage: 'exact' });
		expect(top('  гэр  ')).toMatchObject({ id: 26027, stage: 'exact' });
	});

	it('finds another Cyrillic spelling', () => {
		expect(top('байваа')).toMatchObject({ id: 12828, stage: 'exact', rank: 'spelling' });
		expect(top('хүмүүн')).toMatchObject({ id: 24462, rank: 'spelling' });
	});

	it('finds ө and о, ү and у loosely, after the exact word', () => {
		expect(ids('өвөл').slice(0, 2)).toEqual([3448, 6355]);
		expect(hits('өвөл')[1]).toMatchObject({ stage: 'exact', rank: 'loose' });
		expect(ids('овол').slice(0, 2)).toEqual([6355, 3448]);
		expect(ids('хүн')[0]).toBe(24462);
		expect(hits('хүн').find((hit) => hit.id === 22804)).toMatchObject({ rank: 'loose' });
		expect(top('хун')).toMatchObject({ id: 22804, rank: 'headword' });
		expect(ids('хун')).toContain(24462);
	});

	it('finds й and и, and words without their ь, loosely', () => {
		expect(top('саин')).toMatchObject({ id: 31035, rank: 'loose' });
		expect(top('анс')).toMatchObject({ id: 237, rank: 'loose' });
	});

	it('finds bichig, and bichig typed with NNBSP or a space for MVS', () => {
		const w = byId.get(12821);
		expect(top(w?.bichig ?? '')).toMatchObject({ id: 12821, stage: 'exact', rank: 'bichig' });
		expect(top(toScript('bain') + NNBSP + toScript('a'))).toMatchObject({
			id: 12821,
			stage: 'exact',
			tier: 0
		});
		expect(top(toScript('bain') + ' ' + toScript('a'))).toMatchObject({ id: 12821, tier: 0 });
	});

	it('finds bichig typed without its MVS through the folded key', () => {
		expect(top(toScript('baina'))).toMatchObject({ id: 12821, stage: 'exact', tier: 1 });
	});

	it('finds bichig typed with the right FVS first, and with a wrong one after', () => {
		expect(top(toScript('nai3ma'))).toMatchObject({ id: 10579, stage: 'exact', rank: 'bichig' });
		expect(top(toScript('nai1ma'))).toMatchObject({ id: 10579, stage: 'exact', tier: 1 });
	});

	it('says "did you mean" for a known misspelling, typed exactly', () => {
		expect(top(toScript('naima'))).toMatchObject({ id: 10579, rank: 'misspelling', tier: 0 });
		expect(top(toScript('eyimü'))).toMatchObject({ id: 3230, rank: 'misspelling' });
		// čima-yi differs from čimay1i only by FVS and MVS, and is still a misspelling.
		expect(top(toScript('čima-yi'))).toMatchObject({ id: 46540, rank: 'misspelling', tier: 0 });
		expect(top('čima-yi')).toMatchObject({ id: 46540, rank: 'misspelling' });
	});

	it('puts the ruled word before the rejected entry it replaced', () => {
		const iimu = hits('iimü');
		expect(iimu[0]).toMatchObject({ id: 3230, rank: 'misspelling' });
		expect(iimu[1]).toMatchObject({ id: 4786, status: 'rejected', rank: 'roman' });
		expect(ids('nay1ma').slice(0, 2)).toEqual([10579, 11255]);
		expect(ids('сая')).toEqual(expect.arrayContaining([31913, 31916, 31911]));
		expect(ids('сая').indexOf(31911)).toBeGreaterThan(ids('сая').indexOf(31916));
	});

	it('leaves rejected entries out when asked', () => {
		const rows = hits('iimü', { rejected: false });
		expect(rows.length).toBeGreaterThan(0);
		expect(rows.every((r) => r.status !== 'rejected')).toBe(true);
	});

	it('finds romanization with γ or g, q or k', () => {
		for (const q of ['baγatur', 'bagatur', 'BAGATUR', 'baghatur']) {
			expect(top(q), q).toMatchObject({ id: 13194, stage: 'exact' });
		}
		for (const q of ['qaγan', 'kagan', 'qagan', 'kaγan']) {
			expect(top(q), q).toMatchObject({ id: 18615, rank: 'roman' });
		}
		expect(top('čimay1i')).toMatchObject({ id: 46540, rank: 'roman', tier: 0 });
		expect(top('cimayi')).toMatchObject({ id: 46540 });
		expect(top('ebul')).toMatchObject({ id: 3448, rank: 'roman', tier: 1 });
	});

	it('finds Latin typed for Cyrillic', () => {
		const cases: [string, number][] = [
			['baatar', 13194],
			['khaan', 18615],
			['haan', 18615],
			['ger', 26027],
			['khvn', 24462],
			['hun', 22804],
			['chamaig', 46540],
			['sain', 31035],
			['tsagaan', 45314],
			['tsetseg', 45987],
			['shine', 32997],
			['munkh', 30103],
			['monkh', 30103],
			['ochir', 53355]
		];
		for (const [q, id] of cases) expect(top(q), q).toMatchObject({ id, stage: 'exact' });
		expect(top('baatar')).toMatchObject({ rank: 'headword' });
	});

	it('breaks ties ruled, then proposed, then the rest', () => {
		const nar = hits('нар', { prefix: false, substring: false });
		expect(nar.slice(0, 3).map((h) => [h.rank, h.status])).toEqual([
			['headword', 'ruled'],
			['headword', 'ruled'],
			['headword', 'proposed']
		]);
		const order = { ruled: 0, proposed: 1, unreviewed: 2, rejected: 3 } as const;
		for (const q of ['нар', 'хаяглах', 'сая', 'гэр', 'баатар', 'bai', toScript('naima')]) {
			const list = hits(q);
			for (let i = 1; i < list.length; i++) {
				const [a, b] = [list[i - 1], list[i]];
				const sameMatch =
					a.stage === b.stage &&
					a.rank === b.rank &&
					a.tier === b.tier &&
					a.alt === b.alt &&
					(a.status === 'rejected') === (b.status === 'rejected');
				if (sameMatch) {
					expect(order[a.status as keyof typeof order]).toBeLessThanOrEqual(
						order[b.status as keyof typeof order]
					);
				}
			}
		}
	});

	it('orders exact before prefix before substring, and by rank within each', () => {
		for (const q of ['баатар', 'гэр', 'ger', 'өвөл', toScript('naima'), 'bai', 'лах']) {
			const list = hits(q, { limit: MAX_LIMIT });
			const stages = list.map((h) => ['exact', 'prefix', 'substring'].indexOf(h.stage));
			expect(stages).toEqual([...stages].sort((a, b) => a - b));
		}
		const live = hits('өвөл', { prefix: false, substring: false });
		const ranks = live.map((h) => rankOf(h.rank ?? 'loose'));
		expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
	});

	it('finds longer words by prefix, shorter first among equals', () => {
		const list = hits('баатар', { substring: false });
		expect(list[0]).toMatchObject({ id: 13194, stage: 'exact' });
		const prefix = list.filter((h) => h.stage === 'prefix');
		expect(prefix.length).toBeGreaterThan(3);
		for (const h of prefix) {
			expect(byId.get(h.id)?.cyrillic.some((c) => c.startsWith('баатар'))).toBe(true);
		}
	});

	it('matches a prefix of one or two letters only to short keys', () => {
		expect(searchQuery('ба')?.sql).toContain('INDEXED BY search_keys_short');
		for (const q of ['х', 'ба', 'k', toScript('ba')]) {
			const prefix = hits(q, { substring: false, limit: MAX_LIMIT }).filter(
				(h) => h.stage === 'prefix'
			);
			expect(prefix.length, q).toBeGreaterThan(0);
			const keys = planQuery(q).keys.map((k) => k.key);
			for (const h of prefix) {
				const forms = keyedForms(byId.get(h.id) as Word);
				const short = forms.some(
					(f) => [...f.key].length <= SHORT_KEY && keys.some((k) => f.key.startsWith(k))
				);
				expect(short, `${q} ${h.id}`).toBe(true);
			}
		}
		const long = hits('баа', { substring: false, limit: MAX_LIMIT });
		expect(long.some((h) => (byId.get(h.id)?.cyrillic[0].length ?? 0) > SHORT_KEY)).toBe(true);
	});

	it('finds a prefix of bichig and of romanization', () => {
		const p = hits(toScript('baγatu'));
		expect(p.some((h) => h.id === 13194 && h.stage === 'prefix')).toBe(true);
		expect(hits('baγatu').some((h) => h.id === 13194 && h.stage === 'prefix')).toBe(true);
	});

	it('finds a word inside another from three characters', () => {
		const list = hits('баатар', { limit: MAX_LIMIT });
		expect(list.find((h) => h.id === 7927)).toMatchObject({ stage: 'substring', rank: null });
		expect(hits('улаанбаатар')[0]).toMatchObject({ id: 7927, stage: 'exact' });
		const inside = hits(toScript('aγatur'), { limit: MAX_LIMIT });
		expect(inside.some((h) => h.id === 13194 && h.stage === 'substring')).toBe(true);
		expect(hits('аа', { prefix: false }).every((h) => h.stage === 'exact')).toBe(true);
	});

	it('finds exact matches only, when asked, for a spelling address', () => {
		const list = hits('сая', { prefix: false, substring: false });
		expect(list.every((h) => h.stage === 'exact')).toBe(true);
		expect(list.map((h) => h.id).sort()).toEqual([31911, 31913, 31916]);
	});

	it('pages without gaps or repeats', () => {
		const all = db.search('баа', { limit: 60 }).rows.map((r) => r.id);
		expect(all.length).toBe(60);
		const pages: number[] = [];
		for (let offset = 0; offset < 60; offset += 15) {
			const { rows, more } = db.search('баа', { limit: 15, offset });
			expect(more).toBe(true);
			pages.push(...rows.map((r) => r.id));
		}
		expect(pages).toEqual(all);
		const last = db.search('улаанбаатар', { limit: 50 });
		expect(last.more).toBe(false);
	});

	it('finds nothing, without error, for a word that is not there', () => {
		expect(db.search('щщщщщ').rows).toEqual([]);
		expect(db.search('qqqqxq').rows).toEqual([]);
	});

	it('runs every hostile query without error and leaves the tables alone', () => {
		const count = () =>
			(db.db.prepare('SELECT count(*) AS n FROM words').get() as { n: number }).n +
			(db.db.prepare('SELECT count(*) AS n FROM search_keys').get() as { n: number }).n;
		const before = count();
		for (const q of NASTY) {
			const start = performance.now();
			expect(() => db.search(q), q).not.toThrow();
			expect(performance.now() - start, q).toBeLessThan(500);
		}
		expect(count()).toBe(before);
	});

	it('takes any text into an FTS5 match without a syntax error', () => {
		const stmt = db.db.prepare('SELECT count(*) AS n FROM search_text WHERE search_text MATCH ?');
		for (const q of NASTY) {
			const match = ftsMatch([q, q.slice(0, 5), 'гэр']);
			if (match !== null) expect(() => stmt.get(match), q).not.toThrow();
		}
		expect(() => stmt.get('NEAR(гэр')).toThrow();
		expect(() => stmt.get(ftsMatch(['NEAR(гэр']))).not.toThrow();
		expect((stmt.get(ftsMatch(['"гэр'])) as { n: number }).n).toBe(0);
	});

	it('finds each entry by its own headword, bichig and romanization', () => {
		const sample = words.filter((_, i) => i % 50 === 0);
		for (const w of sample) {
			const options = { prefix: false, substring: false, limit: MAX_LIMIT };
			const cyr = hits(w.cyrillic[0], options).find((h) => h.id === w.id);
			expect(cyr, w.cyrillic[0]).toMatchObject({ stage: 'exact', rank: 'headword' });
			const bichig = hits(w.bichig, options).find((h) => h.id === w.id);
			expect(bichig, w.roman).toMatchObject({ stage: 'exact', rank: 'bichig', tier: 0 });
			// Latin romanization can also read as the Cyrillic headword, which ranks higher.
			const roman = hits(w.roman, options).find((h) => h.id === w.id);
			expect(roman?.stage, w.roman).toBe('exact');
			expect(rankOf(roman?.rank ?? 'loose'), w.roman).toBeLessThanOrEqual(rankOf('roman'));
		}
	});

	it('finds each misspelling as a misspelling of its word', () => {
		for (const w of words) {
			for (const m of w.misspellings ?? []) {
				const h = hits(m.bichig, { prefix: false, substring: false, limit: MAX_LIMIT }).find(
					(x) => x.id === w.id
				);
				expect(h, m.roman).toMatchObject({ stage: 'exact', rank: 'misspelling', tier: 0 });
			}
		}
	});
});

describe('searchQuery over words, places, bodies and people', () => {
	const entry = (id: number, cyrillic: string, over: Partial<Word> = {}): Word => ({
		id,
		lang: 'mn',
		bichig: toScript('ger'),
		roman: 'ger',
		cyrillic: [cyrillic],
		kind: 'stem',
		status: 'unreviewed',
		...over
	});
	const person = (id: number, cyrillic: string, bearers: number) =>
		entry(id, cyrillic, { names: ['person'], bearers });
	const MANY = 1200;
	const { db, search } = searchDb([
		person(1, 'Бат', 5),
		person(2, 'Батбаяр', 800),
		person(3, 'Батаа', 900),
		person(4, 'Батмэнд', 700),
		entry(5, 'Батсүмбэр', { names: ['soum'], en: 'Batsümber' }),
		entry(6, 'бат'),
		entry(7, 'батлах'),
		entry(8, 'Монгол Улсын Их Хурал', {
			names: ['body'],
			short: ['УИХ'],
			en: 'State Great Khural'
		}),
		entry(9, 'Батлан хамгаалах яам', { names: ['body'], short: ['БХЯ'] }),
		entry(10, 'яам'),
		entry(11, 'гэх мэт', { short: ['г.м.'] }),
		entry(12, 'нэмэгдсэн өртгийн албан татвар', { short: ['НӨАТ'], en: 'value added tax' }),
		...Array.from({ length: MANY }, (_, i) => entry(100 + i, 'орой')),
		entry(99, 'Цагаан орой', { names: ['mountain'] })
	]);
	const ids = (q: string, options?: Parameters<SearchDb['search']>[1]) =>
		search(q, options).rows.map((r) => r.id);
	const first = (q: string) => {
		const [{ id, score }] = search(q).rows;
		return { id, ...decodeScore(score) };
	};
	const bySet = (q: string) => {
		const query = searchQuery(q);
		const rows = db.prepare(query?.countSql ?? '').all(...(query?.params ?? []));
		return Object.fromEntries(
			(rows as { part: number; n: number }[]).map(({ part, n }) => [SET_ORDER[part], n])
		);
	};

	it('puts words first at an equal match, then places, bodies and people, the most borne first', () => {
		expect(ids('бат')).toEqual([6, 1, 7, 5, 9, 3, 2, 4]);
		expect(ids('батм')).toEqual([4]);
		expect(ids('батмэнд')).toEqual([4]);
		expect(ids('batmend')).toEqual([4]);
	});

	it('finds an abbreviation however it is typed', () => {
		for (const q of ['УИХ', 'уих', 'у.и.х.', 'uikh']) {
			expect(first(q), q).toMatchObject({ id: 8, stage: 'exact', rank: 'short' });
		}
		for (const q of ['г.м.', 'гм', 'ГМ']) expect(first(q), q).toMatchObject({ id: 11 });
		expect(first('ноат')).toMatchObject({ id: 12, stage: 'exact', rank: 'loose' });
	});

	it('finds an English name, and never as a romanization', () => {
		expect(first('batsumber')).toMatchObject({ id: 5 });
		expect(first('State Great Khural')).toMatchObject({ id: 8, stage: 'exact', rank: 'en' });
		expect(first('value added')).toMatchObject({ id: 12, stage: 'prefix', rank: 'en' });
		expect(ids('added tax')).toEqual([12]);
	});

	it('finds a phrase with its spaces or without, and by a later word of it', () => {
		for (const q of ['Монгол Улсын Их Хурал', 'монголулсыниххурал']) {
			expect(first(q), q).toMatchObject({ id: 8, stage: 'exact', rank: 'headword' });
		}
		expect(ids('их хурал')).toEqual([8]);
		expect(ids('яам')).toEqual([10, 9]);
	});

	it('searches one set alone, and counts every set whichever was asked for', () => {
		expect(ids('бат', { set: 'people' })).toEqual([1, 3, 2, 4]);
		expect(ids('бат', { set: 'places' })).toEqual([5]);
		expect(bySet('бат')).toEqual({ words: 2, places: 1, bodies: 1, people: 4 });
		expect(searchQuery('бат', { set: 'people' })?.countSql).toBe(searchQuery('бат')?.countSql);
	});

	it('is not kept from a set by the many matches of another', () => {
		expect(ids('рой', { set: 'places' })).toEqual([99]);
		expect(bySet('рой')).toEqual({ words: 1000, places: 1 });
	});
});

describe('searchQuery on homographs', () => {
	const base = { lang: 'mn', kind: 'stem', roman: 'ger', bichig: toScript('ger') } as const;
	const word = (id: number, status: Word['status'], cyrillic: string[]): Word => ({
		...base,
		id,
		cyrillic,
		status,
		...(status === 'ruled' || status === 'rejected'
			? { review: { by: 1, date: '2026-11-28', basis: 'reviewed' } }
			: {})
	});
	const db = searchDb([
		word(1, 'unreviewed', ['гэр']),
		word(2, 'rejected', ['гэр']),
		word(3, 'ruled', ['гэр']),
		word(4, 'proposed', ['гэр'])
	]);
	const order = (q: string) => db.search(q).rows.map((r: SearchRow) => r.id);

	it('lists every entry of one spelling, ruled, proposed, the rest, rejected last', () => {
		expect(order('гэр')).toEqual([3, 4, 1, 2]);
		expect(order(toScript('ger'))).toEqual([3, 4, 1, 2]);
		expect(order('ger')).toEqual([3, 4, 1, 2]);
	});
});
