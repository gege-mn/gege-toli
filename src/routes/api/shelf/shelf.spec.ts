import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Shelf } from '#lib/shelf.ts';
import { freshDb } from '#lib/server/test/db.ts';
import { answer, routeEvent } from '#lib/server/test/route.ts';
import { seedReal } from '#lib/server/test/words.ts';
import { GET } from './+server.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await seedReal(db, [3230, 4786, 46526, 46541, 1, 45355, 709]);
});
afterAll(() => dispose());

const get = (query: string) =>
	GET(routeEvent({ db, path: `/api/shelf?${query}` }) as unknown as Parameters<typeof GET>[0]);
const shelf = async (query: string) => {
	const { words, ...rest } = await (await get(query)).json<Shelf>();
	return { ...rest, ids: words.map((w) => w.id) };
};

it('reads a set from its start, on from an entry either way, and around one', async () => {
	const all = await shelf('set=words');
	expect(all).toMatchObject({ set: 'words', at: -1, before: false, after: false });
	const [first, second, third] = all.ids;
	expect(await shelf(`set=words&after=${second}&limit=1`)).toEqual({
		set: 'words',
		ids: [third],
		at: -1,
		before: true,
		after: true
	});
	expect((await shelf(`set=words&before=${second}`)).ids).toEqual([first]);
	expect(await shelf(`set=words&at=${second}&limit=1`)).toMatchObject({
		ids: [first, second, third],
		at: 1
	});
	expect((await shelf('set=people')).ids).toEqual([]);
});

it('lets caches keep an answer as they keep a suggestion', async () => {
	expect((await get('set=words')).headers.get('cache-control')).toMatch(/^public, max-age=\d+/);
});

it('refuses a set, a number or an entry it does not know', async () => {
	const status = async (query: string) => {
		const a = await answer(() => get(query));
		return a.kind === 'error' ? a.status : a.kind;
	};
	expect(await status('')).toBe(400);
	expect(await status('set=persons')).toBe(400);
	expect(await status('set=words&after=x')).toBe(400);
	expect(await status('set=words&at=999')).toBe(404);
	expect(await status('set=words&before=999')).toBe(404);
});
