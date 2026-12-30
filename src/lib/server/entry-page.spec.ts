import { afterAll, beforeAll, expect, it } from 'vitest';
import { definitionsOf } from './definitions.ts';
import { changeDefinition } from './editorial/index.ts';
import { as, CARA, ED, reset, seed, word } from './editorial/test/fixtures.ts';
import { entryPage } from './entry-page.ts';
import { freshDb } from './test/db.ts';
import { routeEvent } from './test/route.ts';
import { putDefinitions } from './test/words.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => {
	({ db, dispose } = await freshDb());
	await reset(db);
	await seed(db, word('aγula'));
	await putDefinitions(db, [
		{ n: 7, cyrillic: ['уул'], words: [1], senses: [{ text: 'өндөр газар' }] }
	]);
});
afterAll(() => dispose());

const page = () =>
	entryPage(
		routeEvent({ db, path: '/w/1', params: { id: '1' } }) as unknown as Parameters<
			typeof entryPage
		>[0]
	);

it('names who wrote in the definitions, once somebody has', async () => {
	expect((await page()).people).not.toHaveProperty(`${ED}`);
	await changeDefinition(db, as(ED), {
		wordId: 1,
		proposal: { n: 7, senses: [{ text: 'хад чулуутай газар' }] },
		version: 1,
		reason: 'r'
	});
	const { people, definitions } = await page();
	expect(definitions).toEqual(await definitionsOf(db, 1));
	expect(definitions).toMatchObject([{ version: 2, writers: [ED] }]);
	expect(people).toHaveProperty(`${ED}`);
	expect(people).not.toHaveProperty(`${CARA}`);
});
