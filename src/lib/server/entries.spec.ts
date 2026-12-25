import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { toScript } from '../bichig/roman';
import { textNumber } from '../search/standing';
import type { Names, Word } from '../words';
import { all, first } from './db';
import {
	changeEntry,
	counts,
	entriesByBichig,
	EntryError,
	getEntries,
	getEntry,
	history,
	planEntryChanges,
	type WordInput
} from './entries';
import { transact, verifyChain } from './events';
import { freshDb } from './test/db';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await db.batch(
		['events', 'words', 'reviews', 'search_keys', 'search_text', 'users'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
	await db.prepare("INSERT INTO users (id, role, created_at) VALUES (1, 'owner', 'now')").run();
});

const word = (roman: string, over: Partial<Word> = {}): WordInput => ({
	lang: 'mn',
	bichig: toScript(roman),
	roman,
	cyrillic: ['уул'],
	kind: over.names ? 'name' : 'word',
	status: 'unchecked',
	...over
});
const review = { by: 1, date: '2026-11-28', basis: 'reviewed' } as const;
const create = (doc: WordInput) => changeEntry(db, { type: 'word.create', actor: 1, doc });
const texts = async () =>
	(await all<{ id: number }>(db, 'SELECT rowid AS id FROM search_text ORDER BY rowid')).map(
		({ id }) => id
	);
const failure = async (p: Promise<unknown>) => {
	try {
		await p;
	} catch (e) {
		if (e instanceof EntryError) return { code: e.code, problems: e.problems };
		throw e;
	}
	throw new Error('it did not fail');
};

describe('changeEntry: create', () => {
	it('numbers from one more than the highest, and writes every table with its event', async () => {
		const a = await create(word('aγula'));
		expect(a).toMatchObject({ id: 1, version: 1, event: { id: 1, type: 'word.create' } });
		const b = await create(word('aγula', { cyrillic: ['агуул', 'агуулах'] }));
		expect(b.id).toBe(2);
		expect(b.event.data).toEqual({
			doc: { id: 2, ...word('aγula', { cyrillic: ['агуул', 'агуулах'] }) }
		});

		const entry = await getEntry(db, 2);
		expect(entry).toMatchObject({ version: 1, lastEvent: 2, needsSplit: true });
		expect(entry?.updatedAt).toBe(b.event.at);
		expect(
			await all(db, 'SELECT key, rank FROM search_keys WHERE word_id = 2 ORDER BY rank')
		).toEqual(
			expect.arrayContaining([
				{ key: 'агуул', rank: 0 },
				{ key: 'агуулах', rank: 1 }
			])
		);
		expect(await texts()).toEqual([1, 2].map((id) => textNumber({ id, ...word('aγula') })));
		expect((await entriesByBichig(db, toScript('aγula'))).map((e) => e.word.id)).toEqual([1, 2]);
	});

	it('keeps numbers past rejected and gapped entries', async () => {
		await db
			.prepare(
				"INSERT INTO words (id, doc, bichig, status, last_event, updated_at) VALUES (40, '{}', 'x', 'rejected', 0, 'now')"
			)
			.run();
		expect((await create(word('aγula'))).id).toBe(41);
	});

	it('gives concurrent creates distinct numbers', async () => {
		const made = await Promise.all(
			['aγula', 'baγatur', 'čaγ', 'dalai', 'ger', 'kele'].map((r) =>
				changeEntry(db, { type: 'word.create', actor: 1, doc: word(r) })
			)
		);
		expect(new Set(made.map((m) => m.id))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
		expect((await counts(db)).total).toBe(6);
		expect((await verifyChain(db)).ok).toBe(true);
	});

	it('shelves an entry by what it names, and weighs a name by its bearers', async () => {
		await create(word('aγula', { cyrillic: ['уул', 'агуул'] }));
		await create(word('dalai', { cyrillic: ['Далай', 'Далаи'], names: ['person'], bearers: 1204 }));
		await create(word('orqun', { cyrillic: ['Орхон'], names: ['aimag', 'soum', 'river'] }));
		await create(word('yeke qural', { cyrillic: ['Их Хурал'], names: ['body'] }));
		const rows = () => all(db, 'SELECT shelf, weight, needs_split FROM words ORDER BY id');
		expect(await rows()).toEqual([
			{ shelf: 'words', weight: 0, needs_split: 1 },
			{ shelf: 'people', weight: 1204, needs_split: 0 },
			{ shelf: 'places', weight: 0, needs_split: 0 },
			{ shelf: 'bodies', weight: 0, needs_split: 0 }
		]);
		await changeEntry(db, {
			type: 'word.edit',
			actor: 1,
			id: 2,
			doc: word('dalai', { cyrillic: ['Далай'], names: ['lake'] })
		});
		expect((await rows())[1]).toEqual({ shelf: 'places', weight: 0, needs_split: 0 });
	});

	it('stores the doc in canonical field order', async () => {
		const scrambled = {
			status: 'checked',
			reviews: [{ basis: 'reviewed', date: '2026-11-28', by: 1 }],
			misspellings: [{ bichig: toScript('aγola'), roman: 'aγola' }],
			kind: 'word',
			cyrillic: ['уул'],
			roman: 'aγula',
			bichig: toScript('aγula'),
			lang: 'mn'
		} as unknown as WordInput;
		await create(scrambled);
		const row = await first<{ doc: string }>(db, 'SELECT doc FROM words WHERE id = 1');
		expect(Object.keys(JSON.parse(row!.doc) as object)).toEqual([
			'id',
			'lang',
			'bichig',
			'roman',
			'cyrillic',
			'kind',
			'status',
			'misspellings',
			'reviews'
		]);
		expect(row!.doc).toContain('"reviews":[{"by":1,"date":"2026-11-28","basis":"reviewed"}]');
		expect(row!.doc).toContain('{"roman":"aγola","bichig"');
	});
});

describe('changeEntry: validation', () => {
	it("refuses a word that fails the format's checks, and writes nothing", async () => {
		const bad = await failure(create(word('aγula', { roman: 'ger' })));
		expect(bad).toEqual({ code: 'invalid', problems: ['roman does not spell bichig'] });
		const unknown = await failure(create({ ...word('aγula'), extra: 1 } as WordInput));
		expect(unknown.problems).toContain('unknown field extra');
		expect(await all(db, 'SELECT id FROM events')).toEqual([]);
		expect(await all(db, 'SELECT id FROM words')).toEqual([]);
	});

	it('refuses a replacement that does not exist or is rejected', async () => {
		const rejected = { status: 'rejected' as const, reviews: [review] };
		expect((await failure(create(word('aγula', { ...rejected, replacedBy: 9 })))).problems).toEqual(
			['replacedBy 9, which does not exist']
		);
		await create(word('ger', rejected));
		expect((await failure(create(word('aγula', { ...rejected, replacedBy: 1 })))).problems).toEqual(
			['replacedBy 1, which is rejected']
		);
	});

	it('refuses a reviewer who is not a contributor', async () => {
		const out = await failure(
			create(word('aγula', { status: 'checked', reviews: [{ ...review, by: 7 }] }))
		);
		expect(out.problems).toEqual(['reviewed by contributor 7, who does not exist']);
	});

	it('refuses a misspelling that is a word, and a word that is a misspelling', async () => {
		await create(word('ger'));
		const m = { roman: 'ger', bichig: toScript('ger') };
		expect((await failure(create(word('aγula', { misspellings: [m] })))).problems).toEqual([
			'misspelling ger is entry 1'
		]);
		await create(word('aγula', { misspellings: [{ roman: 'aγola', bichig: toScript('aγola') }] }));
		expect((await failure(create(word('aγola')))).problems).toEqual([
			'entry 2 lists this spelling as a misspelling'
		]);
		expect((await create(word('aγola', { status: 'rejected', reviews: [review] }))).id).toBe(3);
	});

	const edit = (id: number, doc: WordInput) =>
		changeEntry(db, { type: 'word.edit', actor: 1, id, doc });

	it('refuses another spelling whose leading one cannot lead it', async () => {
		await create(word('aγula'));
		await create(word('aγola', { variantOf: 1 }));
		await create(word('ger', { cyrillic: ['гэр'] }));
		await create(word('ker', { status: 'rejected', reviews: [review] }));
		const refused = async (variantOf: number) =>
			(await failure(create(word('aγulan', { variantOf })))).problems;
		expect(await refused(9)).toEqual(['variantOf 9, which does not exist']);
		expect(await refused(2)).toEqual(['variantOf 2, which is not a leading spelling']);
		expect(await refused(3)).toEqual(['variantOf 3, which is another word']);
		expect(await refused(4)).toEqual(['variantOf 4, which is not a leading spelling']);
	});

	it('refuses a change that leaves a spelling without its leading one', async () => {
		await create(word('aγula'));
		await create(word('aγola', { variantOf: 1 }));
		await create(word('aγulan'));
		const refused = async (doc: WordInput) => (await failure(edit(1, doc))).problems;
		expect(await refused(word('aγula', { status: 'rejected', reviews: [review] }))).toEqual([
			'entry 2 is variantOf this one, which is not a leading spelling'
		]);
		expect(await refused(word('aγula', { variantOf: 3 }))).toEqual([
			'entry 2 is variantOf this one, which is not a leading spelling'
		]);
		expect(await refused(word('aγula', { cyrillic: ['агуул'] }))).toEqual([
			'entry 2 is variantOf this one, which is another word'
		]);
		expect((await edit(1, word('aγula', { cyrillic: ['агуул', 'уул'] }))).version).toBe(2);
	});

	it('refuses a place that lies in what is not one', async () => {
		const orkhon = { cyrillic: ['Орхон'], names: ['aimag' as const] };
		const inside = (within: number[]) =>
			word('dalai', { cyrillic: ['Далай'], names: ['soum'], within: { soum: within } });
		await create(word('aγula'));
		await create(word('orqun', orkhon));
		expect((await failure(create(inside([1, 2, 8])))).problems).toEqual([
			'within 1, which is not another place',
			'within 8, which is not another place'
		]);
		await create(inside([2]));
		expect((await failure(edit(3, inside([3])))).problems).toEqual([
			'within 3, which is not another place'
		]);
		expect(
			(await failure(edit(2, word('orqun', { cyrillic: ['Орхон'], names: ['person'] })))).problems
		).toEqual(['entry 3 is within this one, which is no longer a place']);
	});

	it('lets an entry that names two places lie in itself, as the soum Булган does', async () => {
		const bulgan = (names: Names[]) =>
			word('bulaγan', { cyrillic: ['Булган'], names, within: { soum: [1] } });
		expect((await failure(create(bulgan(['soum'])))).problems).toEqual([
			'within 1, which is not another place'
		]);
		expect((await create(bulgan(['aimag', 'soum']))).id).toBe(1);
	});

	const name = (roman: string, over: Partial<Word> = {}) =>
		word(roman, { cyrillic: ['Гэр'], names: ['person'], ...over });
	const ger = [{ roman: 'ger', bichig: toScript('ger') }];

	it('holds a misspelling against the words of its own set only', async () => {
		await create(name('ger'));
		await create(word('aγula', { misspellings: ger }));
		expect((await failure(create(name('gerel', { misspellings: ger })))).problems).toEqual([
			'misspelling ger is entry 1'
		]);
	});

	it('refuses a word spelled as a misspelling in its own set, also when a name becomes one', async () => {
		await create(word('aγula', { misspellings: ger }));
		await create(name('ger'));
		expect((await failure(edit(2, word('ger')))).problems).toEqual([
			'entry 1 lists this spelling as a misspelling'
		]);
		expect((await edit(2, name('ger', { bearers: 2 }))).version).toBe(2);
	});

	it('refuses to reject an entry that replaces another', async () => {
		const target = await create(word('ger'));
		await create(word('ker', { status: 'rejected', reviews: [review], replacedBy: target.id }));
		const out = await failure(
			changeEntry(db, {
				type: 'word.edit',
				actor: 1,
				id: target.id,
				doc: word('ger', { status: 'rejected', reviews: [review] })
			})
		);
		expect(out.problems).toEqual(['entry 2 is replaced by this one, so it cannot be rejected']);
	});
});

describe('changeEntry: edit', () => {
	it('bumps the version, replaces the search rows and records the event', async () => {
		await create(word('aγula', { cyrillic: ['уул', 'агуул'] }));
		const edit = await changeEntry(db, {
			type: 'word.edit',
			actor: 1,
			id: 1,
			expectedVersion: 1,
			doc: word('aγula', { cyrillic: ['агуул'], status: 'checked', reviews: [review] }),
			reason: 'one word',
			suggestionId: 4
		});
		expect(edit).toMatchObject({ id: 1, version: 2, event: { id: 2, wordId: 1, suggestionId: 4 } });
		expect(edit.event.data).toMatchObject({ version: 2, doc: { cyrillic: ['агуул'] } });
		expect(await getEntry(db, 1)).toMatchObject({ version: 2, lastEvent: 2, needsSplit: false });
		expect(await all(db, 'SELECT key FROM search_keys WHERE rank < 2 AND word_id = 1')).toEqual([
			{ key: 'агуул' }
		]);
		expect(await all(db, 'SELECT word_id, actor, date FROM reviews')).toEqual([
			{ word_id: 1, actor: 1, date: '2026-11-28' }
		]);
		expect(await texts()).toEqual([textNumber({ id: 1, ...word('aγula', { status: 'checked' }) })]);
		expect((await history(db, 1)).map((e) => e.type)).toEqual(['word.edit', 'word.create']);
		expect(await counts(db)).toEqual({
			verified: 0,
			checked: 1,
			unchecked: 0,
			rejected: 0,
			total: 1,
			words: 1,
			needsSplit: 0
		});
	});

	it('refuses a stale version', async () => {
		await create(word('aγula'));
		const edit = (n: number) =>
			changeEntry(db, {
				type: 'word.edit',
				actor: 1,
				id: 1,
				expectedVersion: n,
				doc: word('aγula')
			});
		await edit(1);
		expect(await failure(edit(1))).toMatchObject({ code: 'conflict' });
		expect((await getEntry(db, 1))?.version).toBe(2);
	});

	it('lets one of two concurrent edits of the same version win', async () => {
		await create(word('aγula'));
		const results = await Promise.allSettled(
			['уул', 'агуул'].map((c) =>
				changeEntry(db, {
					type: 'word.edit',
					actor: 1,
					id: 1,
					expectedVersion: 1,
					doc: word('aγula', { cyrillic: [c] })
				})
			)
		);
		expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		const lost = results.find((r) => r.status === 'rejected');
		expect((lost?.reason as EntryError).code).toBe('conflict');
		expect((await getEntry(db, 1))?.version).toBe(2);
	});

	it('refuses an entry that does not exist, or a doc with another id', async () => {
		expect(
			await failure(changeEntry(db, { type: 'word.edit', actor: 1, id: 5, doc: word('aγula') }))
		).toEqual({ code: 'not-found', problems: [] });
		await create(word('aγula'));
		expect(
			(
				await failure(
					changeEntry(db, { type: 'word.edit', actor: 1, id: 1, doc: { ...word('aγula'), id: 2 } })
				)
			).problems
		).toEqual(['doc.id 2 is not 1']);
	});
});

describe('changeEntry: split', () => {
	it('keeps one word in the entry and makes a new entry for the other', async () => {
		await create(word('aγula', { cyrillic: ['уул', 'агуул'] }));
		const split = await changeEntry(db, {
			type: 'word.split',
			actor: 1,
			id: 1,
			expectedVersion: 1,
			doc: word('aγula'),
			into: word('aγula', { cyrillic: ['агуул'] }),
			reason: 'two words'
		});
		expect(split).toMatchObject({ id: 1, version: 2, into: { id: 2 } });
		expect(split.event).toMatchObject({
			type: 'word.split',
			data: { into: 2 },
			reason: 'two words'
		});
		expect(split.into?.event).toMatchObject({ type: 'word.create', wordId: 2, data: { from: 1 } });
		const both = await getEntries(db, [2, 1, 2]);
		expect(both.get(1)?.word.cyrillic).toEqual(['уул']);
		expect(both.get(2)).toMatchObject({ version: 1, lastEvent: split.into?.event.id });
		expect((await verifyChain(db)).ok).toBe(true);
	});

	it('writes neither entry when the new one is invalid', async () => {
		await create(word('aγula', { cyrillic: ['уул', 'агуул'] }));
		const out = await failure(
			changeEntry(db, {
				type: 'word.split',
				actor: 1,
				id: 1,
				doc: word('aγula'),
				into: word('aγula', { roman: 'ger' })
			})
		);
		expect(out.problems).toEqual(['new entry: roman does not spell bichig']);
		expect((await getEntry(db, 1))?.version).toBe(1);
		expect(await getEntry(db, 2)).toBeNull();
	});
});

describe('planEntryChanges', () => {
	it('plans several changes for one batch, numbering new entries in turn', async () => {
		await create(word('aγula'));
		const { events, result } = await transact(db, async () => {
			const plan = await planEntryChanges(db, [
				{ type: 'word.create', actor: 1, doc: word('ger') },
				{
					type: 'word.edit',
					actor: 1,
					id: 1,
					doc: word('aγula', { pos: ['noun'] }),
					expectedVersion: 1
				},
				{ type: 'word.create', actor: 1, doc: word('kele') }
			]);
			return { ...plan, result: plan.changed };
		});
		expect(result).toEqual([
			{ id: 2, version: 1 },
			{ id: 1, version: 2 },
			{ id: 3, version: 1 }
		]);
		expect(events.map((e) => [e.type, e.wordId])).toEqual([
			['word.create', 2],
			['word.edit', 1],
			['word.create', 3]
		]);
		expect((await getEntry(db, 3))?.lastEvent).toBe(events[2].id);
		expect((await verifyChain(db)).ok).toBe(true);
	});

	it('judges the changes against each other, naming the entry of each problem', async () => {
		const out = await failure(
			planEntryChanges(db, [
				{ type: 'word.create', actor: 1, doc: word('ger') },
				{
					type: 'word.create',
					actor: 1,
					doc: word('aγula', { misspellings: [{ roman: 'ger', bichig: toScript('ger') }] })
				},
				{ type: 'word.create', actor: 1, doc: word('kele', { roman: 'ger' }) }
			])
		);
		expect(out).toEqual({ code: 'invalid', problems: ['entry 3: roman does not spell bichig'] });
		const cross = await failure(
			planEntryChanges(db, [
				{ type: 'word.create', actor: 1, doc: word('ger') },
				{
					type: 'word.create',
					actor: 1,
					doc: word('aγula', { misspellings: [{ roman: 'ger', bichig: toScript('ger') }] })
				}
			])
		);
		expect(cross.problems).toEqual([
			'entry 2 lists this spelling as a misspelling',
			'misspelling ger is entry 1'
		]);
	});

	it('refuses the same entry twice', async () => {
		await create(word('aγula'));
		const edit = { type: 'word.edit', actor: 1, id: 1, doc: word('aγula') } as const;
		await expect(planEntryChanges(db, [edit, edit])).rejects.toThrow('entry 1 changed twice');
	});
});
