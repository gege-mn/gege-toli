import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as suggestGET } from '../../routes/api/suggest/+server';
import { MAX_OFFSET } from '../search/sql';
import { all } from './db';
import { lookupSpelling, search, type Hit } from './search';
import { SUGGEST_CACHE, SUGGEST_LIMIT, suggestions, type Suggested } from './suggest';
import { freshDb } from './test/db';
import type { Word } from '../words';
import { madeUp, putDefinitions, putWords, realWords } from './test/words';

const NNBSP = String.fromCodePoint(0x202f);

const IDS = [
	26027, 12828, 24462, 22804, 3448, 6355, 31035, 237, 12821, 10579, 11255, 3230, 4786, 46540, 31913,
	31916, 31911, 13194, 18615, 108449, 45314
];
// Two people, a country, a body and a term, which data/ may number otherwise.
const NAMED: Word[] = [
	madeUp(900_001, 'nara', { cyrillic: ['Нар'], names: ['person'], bearers: 12 }),
	madeUp(900_002, 'narantuyaγ-a', { cyrillic: ['Нарантуяа'], names: ['person'], bearers: 9000 }),
	madeUp(900_003, 'narantu ulus', {
		cyrillic: ['Наран Улс'],
		names: ['country'],
		code: 'JP',
		en: 'Japan'
	}),
	madeUp(900_004, 'naran-u yeke qural', {
		cyrillic: ['Нарны Их Хурал'],
		names: ['body'],
		short: ['НИХ'],
		en: 'State Great Sun'
	}),
	madeUp(900_005, 'naran-u kompani', { cyrillic: ['нарны компани'], short: ['ННК'] })
];
const words = [...realWords(IDS, ['баа', 'гэр']), ...NAMED];
const byId = new Map(words.map((w) => [w.id, w]));
const SENSE =
	'манай гарагийн гэрэл дулааныг өгдөг, өглөө зүүнээс мандаж орой баруунд жаргадаг тэнгэрийн эрхэс';
const bichigOf = (id: number) => byId.get(id)?.bichig ?? '';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await putWords(db, words);
	await putDefinitions(db, [
		{ n: 1, cyrillic: ['нарны компани'], words: [900_005], senses: [{ text: SENSE }] },
		{ n: 2, cyrillic: ['гэр'], words: [26027], senses: [{ text: '' }, { text: 'айлын байр' }] }
	]);
});
afterAll(() => dispose());

const top = async (q: string) => (await search(db, q)).hits[0];
const find = async (q: string, id: number) =>
	(await search(db, q, { limit: 100 })).hits.find((h) => h.id === id);

describe('search on D1', () => {
	it('finds a Cyrillic headword and says so', async () => {
		expect(await top('гэр')).toMatchObject({
			id: 26027,
			bichig: bichigOf(26027),
			roman: 'ger',
			cyrillic: ['гэр'],
			status: 'unchecked',
			match: { kind: 'headword', stage: 'exact', folded: false, field: 'cyrillic', text: 'гэр' }
		});
	});

	it('finds another Cyrillic spelling and names it', async () => {
		expect((await top('байваа'))?.match).toMatchObject({
			kind: 'spelling',
			field: 'cyrillic',
			text: 'байваа'
		});
		expect((await top('хүмүүн'))?.match).toMatchObject({ kind: 'spelling', text: 'хүмүүн' });
	});

	it('finds bichig as written, and without its MVS as folded', async () => {
		expect(await top(bichigOf(12821))).toMatchObject({
			id: 12821,
			match: { kind: 'bichig', field: 'bichig', text: bichigOf(12821), folded: false }
		});
		expect(await top(toScript('bain') + NNBSP + toScript('a'))).toMatchObject({
			id: 12821,
			match: { kind: 'bichig', folded: false }
		});
		expect(await top(toScript('baina'))).toMatchObject({
			id: 12821,
			match: { kind: 'bichig', folded: true }
		});
	});

	it('finds romanization with γ or g, q or k, and shows the romanization', async () => {
		for (const q of ['qaγan', 'kagan']) {
			expect(await top(q), q).toMatchObject({
				id: 18615,
				match: { kind: 'roman', field: 'roman', text: 'qaγan' }
			});
		}
	});

	it('says "did you mean" for a misspelling, with the misspelling', async () => {
		const naima = await top(toScript('naima'));
		expect(naima).toMatchObject({ id: 10579, roman: 'nai3ma', match: { kind: 'misspelling' } });
		expect(naima?.match.misspelling).toEqual({ roman: 'naima', bichig: toScript('naima') });
		expect(naima?.match.text).toBe(toScript('naima'));
		const latin = await top('čima-yi');
		expect(latin).toMatchObject({
			id: 46540,
			match: { kind: 'misspelling', field: 'misspelling', text: 'čima-yi' }
		});
	});

	it('finds Cyrillic loosely, after the exact word', async () => {
		expect(await top('саин')).toMatchObject({
			id: 31035,
			match: { kind: 'loose', field: 'cyrillic', text: 'сайн' }
		});
		const hun = (await search(db, 'хүн')).hits;
		expect(hun.slice(0, 2).map((h) => [h.id, h.match.kind])).toEqual([
			[24462, 'headword'],
			[22804, 'loose']
		]);
	});

	it('finds Latin typed for Cyrillic as the headword', async () => {
		expect(await top('baatar')).toMatchObject({ id: 13194, match: { kind: 'headword' } });
		expect(await top('tsagaan')).toMatchObject({ id: 45314, match: { text: 'цагаан' } });
	});

	it('finds longer words by prefix and words inside others', async () => {
		const hits = (await search(db, 'баатар', { limit: 100 })).hits;
		const prefix = hits.filter((h) => h.match.stage === 'prefix');
		expect(prefix.length).toBeGreaterThan(0);
		for (const h of prefix) expect(h.match.text.startsWith('баатар'), h.match.text).toBe(true);
		expect(hits.find((h) => h.id === 108449)?.match).toMatchObject({
			kind: 'substring',
			stage: 'substring',
			field: 'cyrillic',
			text: 'Улаанбаатар'
		});
		expect((await find(toScript('aγatur'), 13194))?.match).toMatchObject({
			kind: 'substring',
			field: 'bichig',
			text: bichigOf(13194)
		});
	});

	it('says what an entry names, is short for and is in English, and what it means', async () => {
		expect(await top('НИХ')).toEqual({
			id: 900_004,
			bichig: bichigOf(900_004),
			roman: 'naran-u yeke qural',
			cyrillic: ['Нарны Их Хурал'],
			kind: 'name',
			status: 'unchecked',
			names: ['body'],
			short: ['НИХ'],
			en: 'State Great Sun',
			match: { kind: 'short', stage: 'exact', folded: false, field: 'short', text: 'НИХ' }
		});
		expect(await top('japan')).toMatchObject({
			id: 900_003,
			match: { kind: 'en', field: 'en', text: 'Japan' }
		});
		expect((await find('great sun', 900_004))?.match).toMatchObject({
			kind: 'substring',
			field: 'en',
			text: 'State Great Sun'
		});
		expect((await top('гэр'))?.gist).toBe('айлын байр');
		expect((await top('ннк'))?.gist).toMatch(/^манай гарагийн .*[^,]…$/u);
	});

	it('counts the entries of each set, and searches one of them alone', async () => {
		const all = await search(db, 'нар');
		expect(all.sets).toMatchObject({ people: 2, places: 1, bodies: 1 });
		expect(all.total).toBe(Object.values(all.sets).reduce((a, b) => a + b));
		const people = await search(db, 'нар', { set: 'people' });
		expect(people.hits.map((h) => h.id)).toEqual([900_001, 900_002]);
		expect(people).toMatchObject({ total: 2, sets: all.sets, hasMore: false });
		expect((await search(db, 'щщщщщ')).sets).toEqual({
			words: 0,
			people: 0,
			places: 0,
			bodies: 0,
			others: 0
		});
	});

	it('lists homographs together, the rejected one after the live ones', async () => {
		const saya = (await search(db, 'сая', { prefix: false, substring: false })).hits;
		expect(saya.map((h) => h.id)).toEqual([31913, 31916, 31911]);
		expect(saya[2]).toMatchObject({ status: 'rejected', replacedBy: 31916 });
		const naim = (await search(db, 'найм')).hits;
		expect(naim.slice(0, 2).map((h) => [h.id, h.status])).toEqual([
			[10579, 'checked'],
			[11255, 'rejected']
		]);
	});

	it('puts rejected entries after every live one of their stage', async () => {
		const list = (await search(db, 'iimü')).hits;
		expect(list[0]).toMatchObject({ id: 3230, match: { kind: 'misspelling' } });
		expect(list[1]).toMatchObject({ id: 4786, status: 'rejected', replacedBy: 3230 });
		for (const q of ['сая', 'найм', 'баа', 'ийм', toScript('naima')]) {
			const hits = (await search(db, q, { limit: 100 })).hits;
			for (const stage of ['exact', 'prefix', 'substring']) {
				const live = hits.filter((h) => h.match.stage === stage).map((h) => h.status);
				const firstRejected = live.indexOf('rejected');
				if (firstRejected >= 0) {
					expect(
						live.slice(firstRejected).every((s) => s === 'rejected'),
						q
					).toBe(true);
				}
			}
		}
		const none = (await search(db, 'сая', { rejected: false })).hits;
		expect(none.every((h) => h.status !== 'rejected')).toBe(true);
	});

	it('pages without gaps or repeats, and says when there is more', async () => {
		const whole = await search(db, 'баа', { limit: 60 });
		expect(whole.hits.length).toBe(60);
		const seen: number[] = [];
		let offset: number | null = 0;
		while (offset !== null && seen.length < 60) {
			const r: Awaited<ReturnType<typeof search>> = await search(db, 'баа', { limit: 15, offset });
			expect(r).toMatchObject({ offset, limit: 15, hasMore: true });
			seen.push(...r.hits.map((h) => h.id));
			offset = r.nextOffset;
		}
		expect(seen).toEqual(whole.hits.map((h) => h.id));
		let total = 0;
		for (let r = await search(db, 'баа', { limit: 100 }); ;) {
			total += r.hits.length;
			if (r.nextOffset === null) break;
			r = await search(db, 'баа', { limit: 100, offset: r.nextOffset });
		}
		const last = await search(db, 'баа', { limit: 10, offset: total - 5 });
		expect(last).toMatchObject({ hasMore: false, nextOffset: null });
		expect(last.hits.length).toBe(5);
		const deep = await search(db, 'а', { limit: 20, offset: MAX_OFFSET });
		expect(deep.nextOffset).toBeNull();
	});

	it('returns nothing, without error, for nothing to look up or nothing found', async () => {
		for (const q of ['', '   ', '123', '?!', NNBSP]) {
			expect(await search(db, q), q).toMatchObject({ hits: [], hasMore: false, script: null });
		}
		expect((await search(db, 'щщщщщ')).hits).toEqual([]);
	});

	it('runs hostile queries harmlessly', async () => {
		const count = async () =>
			(
				await all<{ n: number }>(
					db,
					'SELECT (SELECT count(*) FROM words) + (SELECT count(*) FROM search_keys) + (SELECT count(*) FROM search_text) AS n'
				)
			)[0].n;
		const before = await count();
		const nasty = [
			"'; DROP TABLE words; --",
			'" OR 1=1 --',
			'гэр"; DELETE FROM words; --',
			"ger') UNION SELECT * FROM words --",
			'"""',
			'NEAR(гэр баатар)',
			'гэр OR баатар',
			'NOT гэр',
			'гэр*',
			'^гэр',
			'text:гэр',
			'{text word_id}: гэр',
			'%гэр%',
			'_',
			'\\',
			'\u0000гэр',
			'гэр\uFFFF',
			'\uD800гэр',
			'😀😀😀',
			'"'.repeat(200),
			'а'.repeat(10_000),
			toScript('a').repeat(5_000),
			'ab'.repeat(5_000),
			'vuoiyetsshkh'.repeat(6)
		];
		for (const q of nasty) {
			await expect(search(db, q), q).resolves.toBeDefined();
			await expect(lookupSpelling(db, q), q).resolves.toBeDefined();
		}
		expect(await count()).toBe(before);
		expect((await top('"гэр"'))?.id).toBe(26027);
	});
});

describe('lookupSpelling', () => {
	const ids = (hits: Hit[]) => hits.map((h) => h.id);

	it('names one entry by its Cyrillic, romanization or bichig', async () => {
		for (const q of ['аньс', 'АНЬС', 'ger', toScript('ger'), 'qaγan', 'kagan']) {
			const r = await lookupSpelling(db, q);
			expect(r.hits.length, q).toBe(1);
			expect(r.redirect, q).toBe(r.hits[0].id);
		}
		expect((await lookupSpelling(db, 'хүмүүн')).redirect).toBe(24462);
		expect((await lookupSpelling(db, bichigOf(10579))).redirect).toBe(10579);
	});

	it('names a person, a place or a body by its name, with its capitals and spaces', async () => {
		for (const [q, id] of [
			['Нарантуяа', 900_002],
			['Наран Улс', 900_003],
			['нарныиххурал', 900_004],
			['naran-u yeke qural', 900_004],
			['НИХ', 900_004],
			[bichigOf(900_004), 900_004]
		] as const) {
			expect((await lookupSpelling(db, q)).redirect, q).toBe(id);
		}
		// An English name is not a spelling of the word.
		expect((await lookupSpelling(db, 'Japan')).hits).toEqual([]);
	});

	it('lists every entry of a spelling that names several, rejected last', async () => {
		const saya = await lookupSpelling(db, 'сая');
		expect(saya.redirect).toBeNull();
		expect(ids(saya.hits)).toEqual([31913, 31916, 31911]);
	});

	it('names the live entry when the only other hit is the rejected one it replaced', async () => {
		for (const [q, live, rejected] of [
			['ийм', 3230, 4786],
			['iimü', 3230, 4786],
			[bichigOf(4786), 3230, 4786],
			['найм', 10579, 11255]
		] as const) {
			const r = await lookupSpelling(db, q);
			expect(ids(r.hits), q).toEqual([live, rejected]);
			expect(r.redirect, q).toBe(live);
		}
		// 31911 is replaced by 31916, but 31913 is a choice of its own.
		expect((await lookupSpelling(db, 'сая')).redirect).toBeNull();
	});

	it('takes a misspelling to its word', async () => {
		const r = await lookupSpelling(db, toScript('naima'));
		expect(r.redirect).toBe(10579);
		expect(r.hits[0].match.kind).toBe('misspelling');
		expect((await lookupSpelling(db, 'čima-yi')).redirect).toBe(46540);
	});

	it('takes nothing but the exact spelling', async () => {
		// хун is its own word; хүн is only a loose match of it.
		expect(ids((await lookupSpelling(db, 'хун')).hits)).toEqual([22804]);
		expect((await lookupSpelling(db, 'саин')).hits).toEqual([]);
		expect((await lookupSpelling(db, toScript('baina'))).hits).toEqual([]);
		expect((await lookupSpelling(db, 'баата')).hits).toEqual([]);
		expect((await lookupSpelling(db, 'tsagaan')).hits).toEqual([]);
		expect((await lookupSpelling(db, '')).hits).toEqual([]);
	});
});

describe('GET /api/suggest', () => {
	const call = async (q: string | null) => {
		const url = new URL('http://localhost:5173/api/suggest');
		if (q !== null) url.searchParams.set('q', q);
		const event = {
			url,
			request: new Request(url),
			platform: { env: { DB: db, ORIGIN: 'http://localhost:5173' } }
		} as unknown as Parameters<typeof suggestGET>[0];
		const response = await suggestGET(event);
		return { response, body: await response.json<Suggested>() };
	};

	it('suggests at most ten live entries, short, and lets them be cached', async () => {
		const { response, body } = await call('баа');
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe(SUGGEST_CACHE);
		expect(response.headers.get('content-type')).toMatch(/^application\/json/);
		expect(body.items.length).toBe(SUGGEST_LIMIT);
		for (const s of body.items) {
			const more = ['text', 'gist'].filter((key) => key in s);
			expect(Object.keys(s).sort()).toEqual(
				['bichig', 'cyrillic', 'id', 'match', 'roman', ...more].sort()
			);
			expect(byId.get(s.id)?.status).not.toBe('rejected');
		}
	});

	it('leads with the word typed, and names a spelling that is not the headword', async () => {
		expect((await call('ГЭР')).body.items[0]).toEqual({
			id: 26027,
			bichig: bichigOf(26027),
			roman: 'ger',
			cyrillic: 'гэр',
			match: 'headword',
			gist: 'айлын байр'
		});
		expect((await call('байваа')).body.items[0]).toMatchObject({
			id: 12828,
			cyrillic: 'байв',
			match: 'spelling',
			text: 'байваа'
		});
		expect((await call(toScript('naima'))).body.items[0]).toMatchObject({
			id: 10579,
			match: 'misspelling',
			text: toScript('naima')
		});
	});

	it('names the abbreviation or the English name that was typed, and says what it means', async () => {
		expect((await call('них')).body.items).toEqual([
			{
				id: 900_004,
				bichig: bichigOf(900_004),
				roman: 'naran-u yeke qural',
				cyrillic: 'Нарны Их Хурал',
				names: ['body'],
				short: ['НИХ'],
				en: 'State Great Sun',
				match: 'short',
				text: 'НИХ'
			}
		]);
		expect((await call('jap')).body.items[0]).toMatchObject({ match: 'en', text: 'Japan' });
		const [{ gist }] = (await call('ннк')).body.items;
		expect(gist?.length).toBeLessThanOrEqual(61);
		expect(gist?.endsWith('…')).toBe(true);
		expect((await call('гэр')).body.items[0].gist).toBe('айлын байр');
	});

	it('is one statement a keystroke', async () => {
		let asked = 0;
		const counting = new Proxy(db, {
			get(target, name) {
				if (name === 'prepare') asked++;
				const value = Reflect.get(target, name) as unknown;
				return typeof value === 'function' ? (value.bind(target) as unknown) : value;
			}
		});
		expect(await suggestions(counting, 'баа')).toHaveLength(SUGGEST_LIMIT);
		expect(asked).toBe(1);
	});

	it('looks inside words only when none starts with the query, and before the closest', async () => {
		expect((await call('баа')).body.items.every((s) => s.match !== 'substring')).toBe(true);
		const { items, near } = (await call('рны их')).body;
		expect(items.map((s) => [s.id, s.match])).toEqual([[900_004, 'substring']]);
		expect(near).toBeUndefined();
	});

	it('gives the closest words when nothing matches, and only then', async () => {
		expect((await call('баатар')).body.near).toBeUndefined();
		const { items, near } = (await call('баатарщщ')).body;
		expect(items).toEqual([]);
		expect(near?.q).toBe('баатар');
		expect(near?.items).toEqual((await call('баатар')).body.items);
		expect((await call('щщщщщщщ')).body).toEqual({ items: [] });
	});

	it('answers an empty or hostile query with an empty list', async () => {
		expect((await call(null)).body).toEqual({ items: [] });
		expect((await call('   ')).body).toEqual({ items: [] });
		expect((await call("'; DROP TABLE words; --")).body.items).toEqual([]);
		expect((await call('а'.repeat(10_000))).response.status).toBe(200);
	});
});
