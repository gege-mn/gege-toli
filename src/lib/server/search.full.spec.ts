import { toScript } from '@gege-mn/mongol-bichig';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LIMITS } from './db';
import { search } from './search';
import { seed } from './seed';
import { freshDb } from './test/db';
import { MAX_LIMIT, searchQuery } from '../search/sql';
import { suggestions } from './suggest';

const root = join(import.meta.dirname, '../../..');
const dir = join(root, 'data/words');
const files = new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const contributors = readFileSync(join(root, 'data/contributors.jsonl'), 'utf8');

const CYRILLIC = [
	'гэр',
	'хүн',
	'ус',
	'мод',
	'сайн',
	'баатар',
	'монгол',
	'хот',
	'эх',
	'аав',
	'ном',
	'сургууль',
	'хэл',
	'үг',
	'өдөр',
	'шөнө',
	'нар',
	'тэнгэр',
	'газар',
	'морь',
	'ямаа',
	'үхэр',
	'хонь',
	'тэмээ',
	'ажил',
	'улаанбаатар',
	'бичиг',
	'хүүхэд',
	'чамайг',
	'байна'
];
const LATIN = [
	'baatar',
	'mongol',
	'ger',
	'khun',
	'sain',
	'tsagaan',
	'nom',
	'us',
	'khot',
	'aav',
	'surguuli',
	'udur',
	'tenger',
	'gazar',
	'mori',
	'yamaa',
	'temee',
	'ajil',
	'ulaanbaatar',
	'bichig',
	'baγatur',
	'mongγol',
	'qaγan',
	'sayin',
	'čaγan',
	'qota',
	'tngri',
	'γajar',
	'morin',
	'keüked'
];
const BICHIG = [
	'ger',
	'kümün',
	'usu',
	'modu',
	'sayin',
	'baγatur',
	'mongγol',
	'qota',
	'eke',
	'ab-a',
	'nom',
	'surγaγuli',
	'kele',
	'üge',
	'edür',
	'söni',
	'naran',
	'tngri',
	'γajar',
	'morin',
	'imaγ-a',
	'üker',
	'qoni',
	'temege',
	'ajil',
	'bičig',
	'keüked',
	'čaγan',
	'qaγan',
	'bayin-a'
].map((r) => toScript(r));
const WORST = [
	'а',
	'б',
	'х',
	'с',
	'a',
	'b',
	's',
	'k',
	toScript('a'),
	toScript('b'),
	'ба',
	'ха',
	'ба',
	'ba',
	'kh',
	'ta',
	toScript('ba'),
	'аан',
	'лах',
	'гаа',
	'ийн',
	'aan',
	'lah',
	'ang',
	toScript('γan'),
	toScript('ula'),
	'баа',
	'тай',
	'хаа'
];

const ms = (t: number) => `${t.toFixed(1)} ms`;
const pct = (xs: number[], p: number) => {
	const s = [...xs].sort((a, b) => a - b);
	return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	const result = await seed(files, contributors);
	for (let i = 0; i < result.statements.length; i += 50) {
		await db.batch(result.statements.slice(i, i + 50).map((s) => db.prepare(s)));
	}
}, 180_000);
afterAll(() => dispose());

async function time(fn: () => Promise<unknown>) {
	const start = performance.now();
	await fn();
	return performance.now() - start;
}

async function measure(name: string, queries: string[], fn: (q: string) => Promise<unknown>) {
	const cold: number[] = [];
	const warm: number[] = [];
	const slow: [string, number][] = [];
	for (const q of queries) cold.push(await time(() => fn(q)));
	for (const q of queries) {
		const runs = [await time(() => fn(q)), await time(() => fn(q)), await time(() => fn(q))];
		const t = pct(runs, 50);
		warm.push(t);
		slow.push([q, t]);
	}
	slow.sort((a, b) => b[1] - a[1]);
	process.stderr.write(
		`${name}: first p50 ${ms(pct(cold, 50))} p95 ${ms(pct(cold, 95))}; ` +
			`again p50 ${ms(pct(warm, 50))} p95 ${ms(pct(warm, 95))}; ` +
			`slowest ${slow
				.slice(0, 3)
				.map(([q, t]) => `${q} ${ms(t)}`)
				.join(', ')}\n`
	);
	return warm;
}

describe('search over the whole of data/', () => {
	it('builds statements within D1’s limits for every query', () => {
		for (const q of [...CYRILLIC, ...LATIN, ...BICHIG, ...WORST]) {
			const query = searchQuery(q, { limit: MAX_LIMIT });
			if (query === null) continue;
			expect(query.params.length).toBeLessThanOrEqual(LIMITS.params);
			expect(new TextEncoder().encode(query.sql).length).toBeLessThan(LIMITS.statementBytes);
		}
	});

	it('reads search_keys through its index, never by a scan', async () => {
		for (const q of ['a', 'гэр', 'tsetseg', toScript('ger'), 'аан']) {
			const query = searchQuery(q);
			if (query === null) continue;
			const plan = await db
				.prepare(`EXPLAIN QUERY PLAN ${query.sql}`)
				.bind(...query.params)
				.all<{ detail: string }>();
			const steps = plan.results.map((r) => r.detail);
			process.stderr.write(`plan ${q}: ${steps.join(' | ')}\n`);
			expect(
				steps.some((d) => /^SCAN s\b/.test(d)),
				q
			).toBe(false);
			expect(steps.filter((d) => /SEARCH s USING/.test(d)).length, q).toBeGreaterThan(0);
		}
	});

	it('reads few rows, however short the query', async () => {
		const read = async (q: string, options = {}) => {
			const query = searchQuery(q, options);
			if (query === null) return 0;
			const r = await db
				.prepare(query.sql)
				.bind(...query.params)
				.all();
			return r.meta.rows_read;
		};
		const suggest = { substring: false, rejected: false, limit: 10 };
		const most: [string, number, number][] = [];
		for (const q of [...WORST, ...CYRILLIC, ...LATIN, ...BICHIG]) {
			most.push([q, await read(q), await read(q, suggest)]);
		}
		const say = (what: string, list: typeof most) =>
			process.stderr.write(
				`rows read, ${what}: ${list
					.sort((x, y) => y[1] - x[1])
					.slice(0, 5)
					.map(([q, a, b]) => `${q} ${a} (suggest ${b})`)
					.join(', ')}\n`
			);
		const words = most.filter(([q]) => [...q].length >= 3);
		say('most', most);
		say('three letters or more', words);
		// Of 726,000 keys, for one letter of a Latin keyboard that is two of the Cyrillic one.
		for (const [q, search, suggested] of most) {
			expect(search, q).toBeLessThan(30_000);
			expect(suggested, q).toBeLessThan(30_000);
		}
		for (const [q, , suggested] of words) expect(suggested, q).toBeLessThan(10_000);
	});

	it('answers realistic queries quickly', { timeout: 120_000 }, async () => {
		for (const [name, qs] of [
			['cyrillic', CYRILLIC],
			['latin', LATIN],
			['bichig', BICHIG]
		] as const) {
			expect(qs.length).toBe(30);
			const warm = await measure(`search ${name}`, qs, (q) => search(db, q));
			expect(pct(warm, 95)).toBeLessThan(150);
		}
	});

	it('answers the worst cases within bounds', { timeout: 120_000 }, async () => {
		const warm = await measure('search worst', WORST, (q) => search(db, q));
		expect(pct(warm, 95)).toBeLessThan(300);
		const deep = await measure('search worst, last page', WORST, (q) =>
			search(db, q, { offset: 1000, limit: 100 })
		);
		expect(pct(deep, 95)).toBeLessThan(400);
	});

	it('suggests quickly as a query is typed', { timeout: 120_000 }, async () => {
		const typed = [...CYRILLIC, ...LATIN, ...BICHIG].flatMap((q) => {
			const chars = [...q];
			return chars.slice(0, 4).map((_, i) => chars.slice(0, i + 1).join(''));
		});
		const warm = await measure('suggest as typed', typed, (q) => suggestions(db, q));
		expect(pct(warm, 95)).toBeLessThan(100);
	});

	it('finds the everyday words first', { timeout: 60_000 }, async () => {
		for (const q of ['гэр', 'баатар', 'хүн']) {
			const r = await search(db, q);
			expect(r.hits[0]?.match, q).toMatchObject({ stage: 'exact', kind: 'headword' });
		}
	});
});
