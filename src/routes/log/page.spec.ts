import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eventFile } from '#lib/events/event.ts';
import { GENESIS } from '#lib/events/hash.ts';
import { all, run } from '#lib/server/db.ts';
import { changeEntry, getEntry } from '#lib/server/entries.ts';
import { COLUMNS } from '#lib/server/events.ts';
import { renderEvents, type EventRow } from '#lib/server/export/events.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { fakeFiles, pageEvent } from '#lib/server/test/page.ts';
import { answer } from '#lib/server/test/route.ts';
import { RAW_INVISIBLE } from '#lib/testing/render.ts';
import { clear, seedReal } from '#lib/server/test/words.ts';
import { renderIn } from '#lib/testing/render.ts';
import { load as loadOne } from './[n]/+page.server.ts';
import One from './[n]/+page.svelte';
import { load } from './+page.server.ts';
import Page from './+page.svelte';
import { FIELDS, VERIFY } from './verify.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await clear(db);
	// ийм, and чамайгаа, whose spelling holds an MVS.
	await seedReal(db, [3230, 46526, 46541]);
});

type List = Awaited<ReturnType<typeof load>>;
type Single = Awaited<ReturnType<typeof loadOne>>;
const list = async (query = '', files?: R2Bucket) => {
	const { event, headers } = pageEvent(`/log${query}`, { db, files });
	return { data: await load(event), headers };
};
const one = async (n: string) => {
	const { event, headers } = pageEvent(`/log/${n}`, { db, params: { n } });
	return { data: await loadOne(event), headers };
};
const showList = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: List) =>
	renderIn(locale, Page, { data } as never, { path: '/log', routeId: '/log' });
const showOne = (locale: 'mn-Mong' | 'mn-MN' | 'en', data: Single) =>
	renderIn(locale, One, { data } as never, { path: `/log/${data.event.id}`, routeId: '/log/[n]' });

const mvsEvent = async () => {
	const row = await db
		.prepare('SELECT id FROM events WHERE word_id = 46526')
		.first<{ id: number }>();
	return row!.id;
};

describe('load /log', () => {
	it('gives every event, imports too, newest first, with the head', async () => {
		const { data, headers } = await list();
		expect(data.events).toHaveLength(3);
		expect(data.events.every((e) => e.type === 'word.import')).toBe(true);
		expect(data.events[0].id).toBeGreaterThan(data.events[1].id);
		expect(data.head.id).toBe(data.events[0].id);
		expect(data.head.hash).toBe(data.events[0].hash);
		expect(data.events.at(-1)!.prevHash).toBe(GENESIS);
		expect(headers['cache-control']).toMatch(/^public/);
		expect(JSON.parse(JSON.stringify(data))).toEqual(data);
		const older = (await list(`?before=${data.events[0].id}`)).data;
		expect(older.events.map((e) => e.id)).toEqual(data.events.slice(1).map((e) => e.id));
	});

	it('says how much there is to download to check it, nothing before the first export', async () => {
		expect((await list()).data.bytes).toBe(0);
		const files = [
			{ name: 'words/a.jsonl', bytes: 5 },
			{ name: 'events/0000001.jsonl', bytes: 2000 },
			{ name: 'events/0050001.jsonl', bytes: 1000 }
		];
		const published = fakeFiles({ 'export/head.json': JSON.stringify({ event: 3, files }) });
		expect((await list('', published)).data.bytes).toBe(3000);
	});

	it('takes the "go to an event" form to that event', async () => {
		expect(await answer(() => list('?event=2'))).toMatchObject({ status: 303, location: '/log/2' });
		expect(await answer(() => list('?event=%202%20'))).toMatchObject({ location: '/log/2' });
		expect(await answer(() => list('?event=abc'))).toMatchObject({ location: '/log' });
	});
});

describe('load /log/[n]', () => {
	it('gives the event, its line in the files and the text that was hashed', async () => {
		const n = await mvsEvent();
		const { data, headers } = await one(String(n));
		expect(data.event.id).toBe(n);
		expect(data.hashMatches).toBe(true);
		expect(data.linkMatches).toBe(true);
		expect(createHash('sha256').update(data.input).digest('hex')).toBe(data.event.hash);
		expect(data.line).toContain('\\u180E');
		expect(data.line).not.toMatch(RAW_INVISIBLE);
		expect(headers['cache-control']).toMatch(/^public, max-age=300/);
	});

	it('is not found for an event that does not exist', async () => {
		for (const n of ['99', '0', 'x', '1.5'])
			expect(await answer(() => one(n)), n).toEqual({ kind: 'error', status: 404 });
	});
});

describe('the log', () => {
	it('lists the events in plain words under their numbers, and how to check them by hand folded', async () => {
		const { data } = await list();
		const { head, body } = showList('en', data);
		expect(head).toContain('<title>Event log · Gege Toli</title>');
		expect(body).toMatch(/class="events h[^"]* counted/);
		expect(body).toContain('Imported');
		expect(body).toContain('href="/en/w/3230"');
		expect(body).toContain('href="/en/u/1"');
		expect(body.replace(/<[^>]*>/g, ''), 'no machine times in what is read').not.toMatch(
			/\d{4}-\d{2}-\d{2}T/
		);
		for (const { id } of data.events)
			expect(body).toMatch(new RegExp(`href="/en/log/${id}"[^>]*>${id}<`));
		expect(body).toContain('action="/en/log"');
		const byHand = body.slice(body.indexOf('<details'), body.indexOf('</details>'));
		expect(byHand).toContain('Check it yourself');
		expect(byHand).toContain(data.head.hash);
		expect(byHand).toContain('data/head.json');
		expect(byHand).toMatch(/href="[^"]*\/data\/events"/);
		expect(byHand).toContain('createHash');
	});

	it('offers the check once there is something published to check', async () => {
		const button = (body: string) => /<button[^>]*>\s*Check the log/.exec(body)![0];
		const { data } = await list();
		const none = showList('en', data).body;
		expect(none).toContain('There are no files to check yet.');
		expect(button(none)).toContain('disabled');
		const some = showList('en', { ...data, bytes: 71_000_000 }).body;
		expect(some).toMatch(/Your browser downloads 71\.0 MB of files/);
		// The check is the page's own work, so its button waits for the page to run.
		expect(button(some)).toContain('disabled');
		expect(showList('en', { ...data, before: 3 }).body).not.toContain('Check the log');
	});

	it('runs as columns on the bichig site, in Cyrillic on the Cyrillic site', async () => {
		const { data } = await list();
		const bichig = showList('mn-Mong', data);
		expect(bichig.head).toContain('<title>Өөрчлөлтийн бүртгэл · Гэгэ толь</title>');
		expect(bichig.body).toMatch(/class="events v[^"]* counted/);
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Өөрчлөлтийн бүртгэл</span>');
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Анх оруулсан</span>');
		expect(bichig.body).toMatch(/class="number[^"]*" href="\/log\/\d+"[^>]*>\d+<\/a>/);
		expect(bichig.body).not.toMatch(/[\u1810-\u1819]/);
		expect(showList('mn-MN', data).body).toContain('Бүртгэлийг шалгах');
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const { head, body } = showList(locale, data);
			expect(body, locale).not.toMatch(RAW_INVISIBLE);
			expect(head, locale).not.toMatch(RAW_INVISIBLE);
		}
	});

	it('says so when the log is empty', async () => {
		await clear(db);
		const { data } = await list();
		expect(showList('en', data).body).toContain('No changes yet');
	});
});

describe('one event of the log', () => {
	it('shows the line, the hashed text with its invisible characters as codes, and its checks', async () => {
		const n = await mvsEvent();
		const { data } = await one(String(n));
		const { head, body } = showOne('en', data);
		expect(head).toContain(`<title>Event ${n} · Gege Toli</title>`);
		expect(body).toContain(data.prevId === null ? 'The first event' : 'Its hash matches the log');
		// The record itself is for whoever checks: under one line.
		const raw = body.slice(body.indexOf('<details'), body.indexOf('</details>'));
		expect(raw).toContain('The raw record and its hash');
		expect(body.indexOf(data.event.hash)).toBeGreaterThan(body.indexOf('<details'));
		expect(body).toContain('href="/en/u/1"');
		expect(data.linkMatches).toBe(true);
		expect(raw).toMatch(/<mark[^>]*>\\u180E<\/mark>/);
		expect(raw).toContain('Invisible characters are shown by their code.');
		expect(raw).toContain(data.event.hash);
		expect(raw).toContain(`data/events/${eventFile(n)}`);
		expect(raw).toContain('download="event-');
		expect(body).toContain('href="/en/w/46526"');
		expect(body).toContain(`href="/en/log/${data.nextId}"`);
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const page = showOne(locale, data);
			expect(page.body, locale).not.toMatch(RAW_INVISIBLE);
			expect(page.head, locale).not.toMatch(RAW_INVISIBLE);
		}
		const bichig = showOne('mn-Mong', data).body;
		expect(bichig).toContain(
			`<span class="vh" lang="mn-Cyrl">${data.prevId === null ? 'Эхний өөрчлөлт' : 'Хэш нь бүртгэлтэй таарч байна'}</span>`
		);
		expect(showOne('mn-MN', data).body).toContain('Хэшлэсэн текст');
	});

	it('tells what it did to its entry: all of it at first, afterwards what changed', async () => {
		const first = (await one(String(await mvsEvent()))).data;
		expect(first.changes.map((change) => change.field)).toContain('bichig');
		const said = showOne('en', first).body;
		expect(said).toContain('As it was then');
		// The spelling that took this one's place, and who checked it, are named.
		expect(first.entries[46541].cyrillic).toEqual(['чамайгаа']);
		expect(said).toContain('href="/en/w/46541"');
		expect(said).toContain('Batmend Ganbaatar');
		const entry = (await getEntry(db, 3230))!;
		const doc = { ...entry.word, pos: ['pronoun' as const] };
		await changeEntry(db, { type: 'word.edit', actor: 1, id: 3230, doc });
		const last = (await list()).data.events[0].id;
		const { data } = await one(String(last));
		expect(data.changes.map((change) => change.field)).toEqual(['pos']);
		expect(showOne('en', data).body).toContain('Pronoun');
	});

	it('says when an event was changed after it was written', async () => {
		const n = await mvsEvent();
		await run(db, `UPDATE events SET reason = 'changed' WHERE id = ?`, n);
		const { data } = await one(String(n));
		expect(data.hashMatches).toBe(false);
		expect(showOne('en', data).body).toContain('The hash does not match');
		const { data: all } = await list();
		const later = all.events[0].id;
		await run(db, `UPDATE events SET prev_hash = ? WHERE id = ?`, 'f'.repeat(64), later);
		const after = (await one(String(later))).data;
		expect(after.linkMatches).toBe(false);
		expect(showOne('en', after).body).toContain('Not linked to the event before');
		const before = (await one(String(all.events[1].id))).data;
		expect(before.linkMatches).toBe(true);
		expect(showOne('en', before).body).toContain('Its hash matches the log');
	});

	it('marks the first event as the first', async () => {
		const { data: all } = await list();
		const firstId = all.events.at(-1)!.id;
		const { data } = await one(String(firstId));
		expect(data.event.prevHash).toBe(GENESIS);
		expect(data.prevId).toBeNull();
		expect(data.linkMatches).toBe(true);
		const { body } = showOne('en', data);
		expect(body).toContain('The first event');
		expect(body).not.toContain('rel="prev"');
		expect(body).toContain(`href="/en/log/${data.nextId}"`);
	});
});

describe('the sample that checks the chain', () => {
	it('checks what the export writes, run by Node in a copy of the files', async () => {
		const rows = await all<EventRow>(db, `SELECT ${COLUMNS.join(', ')} FROM events ORDER BY id`);
		const last = rows.at(-1)!;
		const dir = mkdtempSync(join(tmpdir(), 'verify-'));
		try {
			mkdirSync(join(dir, 'data/events'), { recursive: true });
			for (const [name, text] of renderEvents(rows))
				writeFileSync(join(dir, 'data/events', name), text);
			writeFileSync(
				join(dir, 'data/head.json'),
				JSON.stringify({ event: last.id, hash: last.hash })
			);
			writeFileSync(join(dir, 'verify.mjs'), VERIFY);
			const run = () =>
				execFileSync(process.execPath, ['verify.mjs'], {
					cwd: dir,
					encoding: 'utf8',
					stdio: 'pipe'
				});
			expect(run().trim()).toBe(`ok: ${last.id} events`);
			const [name, text] = [...renderEvents(rows)][0];
			writeFileSync(join(dir, 'data/events', name), text.replace('"actor":1', '"actor":2'));
			expect(run).toThrow(/event \d+/);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
		expect(FIELDS).toHaveLength(10);
	});
});
