import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { formatContributor } from '../contributors';
import { formatWord, type Word } from '../words';
import { all } from './db';
import { counts, getEntry } from './entries';
import { getEvent, verifyChain } from './events';
import { seed, SEED_AT } from './seed';
import { freshDb } from './test/db';

const w = (id: number, roman: string, over: Partial<Word> = {}): Word => ({
	id,
	lang: 'mn',
	bichig: toScript(roman),
	roman,
	cyrillic: ['уул'],
	kind: 'stem',
	status: 'unreviewed',
	...over
});
const review = { by: 1, date: '2026-11-27', basis: 'reviewed' } as const;
const lines = (...words: Word[]) => words.map(formatWord).join('\n') + '\n';

// Given out of name order on purpose: the seed sorts shards by name.
const files = new Map([
	[
		'ga.jsonl',
		lines(
			w(4, 'gar', { status: 'rejected', review, replacedBy: 3 }),
			w(3, 'ger', {
				cyrillic: ['гэр'],
				status: 'ruled',
				misspellings: [{ roman: 'gir', bichig: toScript('gir') }],
				review
			})
		)
	],
	[
		'a.jsonl',
		lines(
			w(1, 'a', { cyrillic: ['а', 'аа'] }),
			w(2, 'aγula-yin', { cyrillic: ['уулын'], kind: 'form' })
		)
	]
]);
const contributors =
	[
		formatContributor({
			id: 1,
			name: { bichig: { given: toScript('bat'), father: toScript('dorji') } }
		}),
		formatContributor({ id: 2 })
	].join('\n') + '\n';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());

describe('seed', () => {
	it('gives the same statements and hashes every time', async () => {
		const a = await seed(files, contributors);
		const b = await seed(new Map([...files].reverse()), contributors);
		expect(b.statements).toEqual(a.statements);
		expect(a).toMatchObject({ words: 4, contributors: 2 });
		expect(a.head).toEqual({
			id: 4,
			hash: '9eb9e01661524367cd9173f5017206d88d974df9d3e1d856382aa83485da8f01'
		});
	});

	it('loads users, entries, search rows and one import event per entry, in file order', async () => {
		const { statements, head } = await seed(files, contributors);
		await db.batch(statements.map((s) => db.prepare(s)));

		expect(await verifyChain(db)).toEqual({ ok: true, checked: 4, head });
		// The same first event as the full data, whose hash is checked in hash.spec.ts.
		expect((await getEvent(db, 1))?.hash).toBe(
			'06bb4b74ec577f80771042832a2108b6e98036d1cda573c75ed6a8e3dd8dcbf6'
		);
		const events = await all<{ id: number; word_id: number; data: string; at: string }>(
			db,
			"SELECT id, word_id, data, at FROM events WHERE type = 'word.import' AND actor = 1 ORDER BY id"
		);
		expect(events.map((e) => [e.id, e.word_id])).toEqual([
			[1, 1],
			[2, 2],
			[3, 4],
			[4, 3]
		]);
		expect(events.every((e) => e.at === SEED_AT)).toBe(true);
		const docs = [...files.values()].flatMap((t) => t.trimEnd().split('\n'));
		for (const e of events) {
			const line = docs.find((l) => (JSON.parse(l) as Word).id === e.word_id);
			expect(e.data).toBe(JSON.stringify({ doc: JSON.parse(line!) as Word }));
		}

		expect(await getEntry(db, 1)).toEqual({
			word: w(1, 'a', { cyrillic: ['а', 'аа'] }),
			version: 1,
			lastEvent: 1,
			needsSplit: true,
			updatedAt: SEED_AT
		});
		expect((await getEntry(db, 3))?.lastEvent).toBe(4);
		expect(await counts(db)).toEqual({
			ruled: 1,
			proposed: 0,
			unreviewed: 2,
			rejected: 1,
			total: 4,
			words: 3,
			needsSplit: 1
		});
		expect(await all(db, 'SELECT id, role, name, display FROM users ORDER BY id')).toEqual([
			{
				id: 1,
				role: 'owner',
				name: JSON.stringify({ bichig: { given: toScript('bat'), father: toScript('dorji') } }),
				display: 'named'
			},
			{ id: 2, role: 'contributor', name: null, display: 'numbered' }
		]);
		expect(await all(db, 'SELECT COUNT(DISTINCT word_id) AS n FROM search_keys')).toEqual([
			{ n: 4 }
		]);
		expect(await all(db, 'SELECT COUNT(*) AS n FROM search_text')).toEqual([{ n: 4 }]);
	});

	it('refuses data that fails its checks', async () => {
		const bad = new Map([['a.jsonl', lines(w(1, 'a'), w(1, 'aγula'))]]);
		await expect(seed(bad, contributors)).rejects.toThrow(/used twice/);
	});
});
