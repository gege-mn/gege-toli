import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { formatEvent } from '../events/event.ts';
import { GENESIS } from '../events/hash.ts';
import { run } from './db.ts';
import { changeEntry, getEntry } from './entries.ts';
import { appendEvents } from './events.ts';
import {
	entryContext,
	entryHistory,
	foundation,
	logEvent,
	logPage,
	recentChanges,
	reviewsBefore
} from './history.ts';
import { publicEvent } from './export/events.ts';
import { people } from './people.ts';
import { freshDb } from './test/db.ts';
import { clear, seedReal } from './test/words.ts';

/** What an edit does that says a word is a pronoun. */
const POS_SAID = {
	field: 'pos',
	from: [],
	to: ['pronoun'],
	added: ['pronoun'],
	removed: []
};

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());

// ийм (checked, with misspellings), iimü (rejected, replaced by ийм), чамайгаа (rejected, replaced
// by 46541), а/аа (several headwords), цаас (an unstable н).
const IDS = [3230, 4786, 46526, 46541, 1, 45355];

beforeEach(async () => {
	await clear(db);
	await seedReal(db, IDS);
	await run(
		db,
		`INSERT INTO users (id, role, name, display, created_at) VALUES
		(2, 'contributor', NULL, 'numbered', 'now'),
		(3, 'reviewer', ?, 'named', 'now'),
		(4, 'contributor', ?, 'numbered', 'now')`,
		JSON.stringify({
			bichig: { given: 'ᠪᠠᠲᠤ', father: 'ᠳᠣᠷᠵᠢ' },
			cyrillic: { given: 'Бат', father: 'Дорж' }
		}),
		JSON.stringify({ bichig: { given: 'ᠪᠠᠲᠤ', father: 'ᠳᠣᠷᠵᠢ' } })
	);
});

const edit3230 = async () => {
	const entry = await getEntry(db, 3230);
	if (!entry) throw new Error('no 3230');
	return changeEntry(db, {
		type: 'word.edit',
		actor: 1,
		id: 3230,
		doc: { ...entry.word, pos: ['pronoun'] },
		reason: 'Төлөөний үг'
	});
};

describe('people', () => {
	it('names only those shown by name, and every number asked for', async () => {
		const found = await people(db, [1, 2, 3, 4, 99, null, 1]);
		expect(Object.keys(found).map(Number)).toEqual([1, 2, 3, 4, 99]);
		expect(found[1].name?.cyrillic).toEqual({ given: 'Батмэнд', father: 'Ганбаатар' });
		expect(found[2]).toEqual({ id: 2, name: null });
		expect(found[3].name?.cyrillic?.given).toBe('Бат');
		expect(found[4]).toEqual({ id: 4, name: null });
		expect(found[99]).toEqual({ id: 99, name: null });
	});
});

describe('entryContext', () => {
	it('gives a checked entry its reviewer and nothing to replace it', async () => {
		const entry = await getEntry(db, 3230);
		const context = await entryContext(db, entry!);
		expect(context.replacement).toBeNull();
		expect(context.homographs).toEqual([]);
		expect(context.people[1].name?.latin?.given).toBe('Batmend');
	});

	it('links a rejected entry to the one that replaced it', async () => {
		const context = await entryContext(db, (await getEntry(db, 4786))!);
		expect(context.replacement).toMatchObject({ id: 3230, roman: 'eimü', status: 'checked' });
		expect(context.onward).toBeNull();
	});

	it('follows a replacement that was itself rejected one step further', async () => {
		// The dictionary refuses this now (46526 points at 46541), but older data could hold it.
		const later = (await getEntry(db, 46541))!;
		const doc = { ...later.word, status: 'rejected', replacedBy: 3230 };
		await run(
			db,
			"UPDATE words SET doc = ?, status = 'rejected' WHERE id = 46541",
			JSON.stringify(doc)
		);
		const context = await entryContext(db, (await getEntry(db, 46526))!);
		expect(context.replacement).toMatchObject({ id: 46541, status: 'rejected' });
		expect(context.onward).toMatchObject({ id: 3230 });
	});

	it('lists the other entries spelled the same, as other words', async () => {
		const cyr = (await getEntry(db, 45355))!.word;
		const twin = await changeEntry(db, {
			type: 'word.create',
			actor: 1,
			doc: {
				lang: 'mn',
				bichig: cyr.bichig,
				roman: cyr.roman,
				cyrillic: ['цаасан'],
				kind: 'form',
				status: 'unchecked'
			}
		});
		const context = await entryContext(db, (await getEntry(db, 45355))!);
		expect(context.homographs.map((h) => h.id)).toEqual([twin.id]);
		const back = await entryContext(db, (await getEntry(db, twin.id))!);
		expect(back.homographs.map((h) => h.id)).toEqual([45355]);
	});
});

describe('entryHistory', () => {
	it('lists every event of the entry, newest first, each against the state before it', async () => {
		await edit3230();
		await appendEvents(db, [
			{
				actor: 3,
				type: 'suggestion.open',
				wordId: 3230,
				suggestionId: 7,
				data: { kind: 'edit', proposal: {} }
			}
		]);
		const { events, people: names } = await entryHistory(db, 3230);
		expect(events.map((e) => e.type)).toEqual(['suggestion.open', 'word.edit', 'word.import']);
		expect(events[0]).toMatchObject({ suggestionId: 7, actor: 3 });
		expect(events[0].changes).toBeUndefined();
		expect(events[1].changes).toEqual([POS_SAID]);
		expect(events[1].reason).toBe('Төлөөний үг');
		expect(events[2].changes?.map((c) => c.field)).toEqual([
			'bichig',
			'lang',
			'cyrillic',
			'kind',
			'status',
			'misspellings',
			'reviews'
		]);
		expect(events[2].at).toBe('2026-11-27T00:00:00.000Z');
		expect(events[0].id).toBeGreaterThan(events[1].id);
		expect(Object.keys(names).map(Number).sort()).toEqual([1, 3]);
	});

	it('names the entry a split made, and where a new entry came from', async () => {
		const entry = (await getEntry(db, 1))!;
		const split = await changeEntry(db, {
			type: 'word.split',
			actor: 1,
			id: 1,
			doc: { ...entry.word, cyrillic: ['а'] },
			into: { ...entry.word, id: undefined, cyrillic: ['аа'] }
		});
		const source = await entryHistory(db, 1);
		expect(source.events[0]).toMatchObject({ type: 'word.split', into: split.into?.id });
		expect(source.events[0].changes).toEqual([
			{ field: 'cyrillic', from: ['а', 'аа'], to: ['а'], added: [], removed: ['аа'] }
		]);
		expect(source.entries[split.into!.id].cyrillic).toEqual(['аа']);
		const made = await entryHistory(db, split.into!.id);
		expect(made.events).toHaveLength(1);
		expect(made.events[0]).toMatchObject({ type: 'word.create', from: 1 });
		expect(made.entries[1].roman).toBe('a');
	});
});

describe('recentChanges', () => {
	it('leaves the imports out, and filters by kind', async () => {
		expect((await recentChanges(db)).events).toEqual([]);
		await edit3230();
		await appendEvents(db, [
			{
				actor: 3,
				type: 'suggestion.open',
				wordId: 3230,
				suggestionId: 7,
				data: { kind: 'edit', proposal: {} }
			},
			{ actor: 1, type: 'role.change', subject: 3, data: { from: 'contributor', to: 'reviewer' } }
		]);
		const all = await recentChanges(db);
		expect(all.events.map((e) => e.type)).toEqual(['role.change', 'suggestion.open', 'word.edit']);
		expect(all.next).toBeNull();
		expect(all.events[0].role).toEqual({ from: 'contributor', to: 'reviewer' });
		expect(all.events[2].changes).toEqual([POS_SAID]);
		expect(all.entries[3230].cyrillic).toEqual(['ийм']);
		expect(all.people[3].name?.cyrillic?.given).toBe('Бат');

		expect((await recentChanges(db, { filter: 'entries' })).events.map((e) => e.type)).toEqual([
			'word.edit'
		]);
		expect((await recentChanges(db, { filter: 'suggestions' })).events).toHaveLength(1);
		expect((await recentChanges(db, { filter: 'roles' })).events[0].subject).toBe(3);
	});

	it('pages by the event before', async () => {
		for (let i = 0; i < 3; i++) {
			await appendEvents(db, [
				{ actor: 1, type: 'role.change', subject: 2, data: { from: 'contributor', to: 'reviewer' } }
			]);
		}
		const first = await recentChanges(db, { limit: 2 });
		expect(first.events).toHaveLength(2);
		expect(first.next).toBe(first.events[1].id);
		const second = await recentChanges(db, { limit: 2, before: first.next });
		expect(second.events).toHaveLength(1);
		expect(second.events[0].id).toBeLessThan(first.events[1].id);
		expect(second.next).toBeNull();
	});
});

describe('the log', () => {
	it('pages every event, imports too, newest first', async () => {
		const page = await logPage(db, null, 4);
		expect(page.events.map((e) => e.id)).toEqual([6, 5, 4, 3]);
		expect(page.next).toBe(3);
		expect((await logPage(db, 3, 4)).events.map((e) => e.id)).toEqual([2, 1]);
	});

	it('names who made each event and the entry it is about', async () => {
		const page = await logPage(db, null, 2);
		expect(Object.keys(page.people)).toEqual(['1']);
		for (const e of page.events) expect(page.entries[e.wordId!]?.id).toBe(e.wordId);
	});
});

describe('the import the dictionary began with', () => {
	it('is read as one: how many entries, when and by whom, from its first and last events', async () => {
		await edit3230();
		const start = await foundation(db);
		expect(start).toMatchObject({ count: IDS.length, first: 1, last: IDS.length });
		expect(start!.actor.id).toBe(1);
		expect(start!.at).toBe('2026-11-27T00:00:00.000Z');
	});

	it('is of the day its last entries came in, when they came on several', async () => {
		const doc = { ...(await getEntry(db, 1))!.word, id: 100_001 };
		const at = '2026-12-24T00:00:00.000Z';
		await appendEvents(db, [{ actor: 1, type: 'word.import', wordId: doc.id, data: { doc }, at }]);
		expect(await foundation(db)).toMatchObject({ count: IDS.length + 1, at });
	});

	it('counts the reviews up to its day in Ulaanbaatar', async () => {
		const start = (await foundation(db))!;
		const latest = (await reviewsBefore(db, start))[0].date;
		const eve = new Date(Date.parse(latest) - 1).toISOString();
		const counted = async (at: string) =>
			(await reviewsBefore(db, { ...start, at })).some((r) => r.date === latest);
		// The day begins there at 16:00 in UTC, the day before.
		expect(await counted(eve.slice(0, 10) + 'T15:59:59.999Z')).toBe(false);
		expect(await counted(eve.slice(0, 10) + 'T16:00:00.000Z')).toBe(true);
	});

	it('is nothing in an empty log', async () => {
		await clear(db);
		expect(await foundation(db)).toBeNull();
	});

	it('shows an event as its file line, with the text its hash covers, checked', async () => {
		const first = await logEvent(db, 1);
		expect(first?.hashMatches).toBe(true);
		expect(first?.linkMatches).toBe(true);
		expect(first?.event.prevHash).toBe(GENESIS);
		expect(first?.nextId).toBe(2);
		expect(first?.prevId).toBeNull();
		expect(first?.input.split('\n').slice(0, 5)).toEqual([
			GENESIS,
			'1',
			'2026-11-27T00:00:00.000Z',
			'1',
			'word.import'
		]);
		const row = (await db.prepare('SELECT * FROM events WHERE id = 1').first())!;
		expect(first?.line).toBe(formatEvent(publicEvent(row as never)));
		expect(first?.line).toMatch(/^\{"id":1,"at":/);
		expect((await logEvent(db, 6))?.nextId).toBeNull();
		expect(await logEvent(db, 99)).toBeNull();
	});

	it('says so when an event was changed after it was written', async () => {
		await run(db, "UPDATE events SET reason = 'changed' WHERE id = 2");
		expect((await logEvent(db, 2))?.hashMatches).toBe(false);
		await run(db, 'UPDATE events SET prev_hash = ? WHERE id = 3', 'f'.repeat(64));
		expect((await logEvent(db, 3))?.linkMatches).toBe(false);
	});
});
