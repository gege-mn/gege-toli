import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GENESIS } from '#lib/events/hash.ts';
import { all, run } from '#lib/server/db.ts';
import { COLUMNS } from '#lib/server/events.ts';
import { renderEvents, type EventRow } from '#lib/server/export/events.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { pageEvent } from '#lib/server/test/page.ts';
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
const list = async (query = '') => {
	const { event, headers } = pageEvent(`/log${query}`, { db });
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
	it('lists the events in plain words, their hashes small, and how to check them folded', async () => {
		const { data } = await list();
		const { head, body } = showList('en', data);
		expect(head).toContain('<title>Event log · Gege Toli</title>');
		expect(body).toMatch(/<ol class="events h[ "]/);
		expect(body).toContain('3 events');
		expect(body).toContain('Newest first');
		expect(body).toContain('Imported');
		expect(body).toContain('href="/en/w/3230"');
		expect(body).toContain('href="/en/u/1"');
		expect(body.replace(/<[^>]*>/g, ''), 'no machine times in what is read').not.toMatch(
			/\d{4}-\d{2}-\d{2}T/
		);
		expect(body).toContain('<details class="check');
		expect(body).toContain(data.events[0].hash.slice(0, 12));
		expect(body).toContain(`href="/en/log/${data.events[0].id}"`);
		expect(body).toContain('action="/en/log"');
		expect(body).toContain('Check the chain yourself');
		expect(body).toContain('data/head.json');
		expect(body).toContain('createHash');
	});

	it('runs as columns on the bichig site, in Cyrillic on the Cyrillic site', async () => {
		const { data } = await list();
		const bichig = showList('mn-Mong', data);
		expect(bichig.head).toContain('<title>Өөрчлөлтийн бүртгэл · Гэгэ толь</title>');
		expect(bichig.body).toMatch(/class="log v[ "]/);
		expect(bichig.body).toContain('class="chain');
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Өөрчлөлтийн бүртгэл</span>');
		expect(bichig.body).toContain('<span class="vh" lang="mn-Cyrl">Анх оруулсан</span>');
		expect(bichig.body).toMatch(/class="n figure[^"]*"[^>]*>[\s\S]*?<\/span>\s*\d+\s*<\/a>/);
		expect(bichig.body).not.toMatch(/[\u1810-\u1819]/);
		expect(showList('mn-MN', data).body).toContain('Гинжийг өөрөө шалгах');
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
		expect(body).toContain('<details class="raw');
		expect(body).toContain('href="/en/u/1"');
		expect(data.linkMatches).toBe(true);
		expect(body).toMatch(/<mark[^>]*>\\u180E<\/mark>/);
		expect(body).toContain(data.event.hash);
		expect(body).toContain(`data/events/${data.event.at.slice(0, 7)}.jsonl`);
		expect(body).toContain('download="event-');
		expect(body).toContain('href="/en/w/46526"');
		expect(body).toContain(`href="/en/log/${data.nextId}"`);
		for (const locale of ['mn-Mong', 'mn-MN', 'en'] as const) {
			const page = showOne(locale, data);
			expect(page.body, locale).not.toMatch(RAW_INVISIBLE);
			expect(page.head, locale).not.toMatch(RAW_INVISIBLE);
		}
		const bichig = showOne('mn-Mong', data).body;
		expect(bichig).toContain(
			`<span class="vh" lang="mn-Cyrl">${data.prevId === null ? 'Эхний өөрчлөлт' : 'Бүртгэлтэйгээ таарч байна'}</span>`
		);
		expect(showOne('mn-MN', data).body).toContain('Хэшлэсэн текст');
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
				execFileSync(process.execPath, ['verify.mjs'], { cwd: dir, encoding: 'utf8' });
			expect(run().trim()).toBe(`ok: ${last.id} events`);
			const [name, text] = [...renderEvents(rows)][0];
			writeFileSync(join(dir, 'data/events', name), text.replace('"actor":1', '"actor":2'));
			expect(run).toThrow(/event \d+/);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
		expect(FIELDS.split('\n')).toHaveLength(10);
	});
});
