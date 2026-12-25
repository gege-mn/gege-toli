import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { changeEntry } from '../entries.ts';
import { freshDb } from '../test/db.ts';
import { changesIn } from './changes.ts';
import { listSuggestions, openSuggestion } from './suggestions.ts';
import { as, at, CARA, OWNER, proposal, reset, review, seed, word } from './test/fixtures.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(() => reset(db));

const LATER = at('2026-11-02T00:00:00.000Z');
const NOTHING_SAID = {
	was: null,
	added: [],
	removed: [],
	fields: [],
	restores: false,
	nothing: false
};
const listed = async () => changesIn(db, (await listSuggestions(db, {})).items);

describe('changesIn', () => {
	it('says what a correction adds, takes out and changes', async () => {
		const id = await seed(db, word('aγula', { cyrillic: ['уул', 'агуул'] }));
		await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['уул', 'уулаа'], pos: ['noun'] })
		});
		expect(await listed()).toEqual({
			1: { ...NOTHING_SAID, added: ['уулаа'], removed: ['агуул'], fields: ['pos'] }
		});
	});

	it('gives the spelling a correction replaces', async () => {
		const id = await seed(db, word('aγula'));
		await openSuggestion(db, as(CARA), { wordId: id, proposal: proposal('aγola') });
		expect((await listed())[1].was).toEqual({ bichig: toScript('aγula'), roman: 'aγula' });
	});

	it('names the Cyrillic where only its order changes', async () => {
		const id = await seed(db, word('aγula', { cyrillic: ['уул', 'агуул'] }));
		await openSuggestion(db, as(CARA), {
			wordId: id,
			proposal: proposal('aγula', { cyrillic: ['агуул', 'уул'] })
		});
		expect((await listed())[1]).toEqual({ ...NOTHING_SAID, fields: ['cyrillic'] });
	});

	it('reads each against the entry as it was when it was written', async () => {
		const [first, second] = [await seed(db, word('aγula')), await seed(db, word('usu'))];
		await openSuggestion(db, as(CARA), {
			wordId: first,
			proposal: proposal('aγula', { cyrillic: ['уул', 'уулаа'] })
		});
		await openSuggestion(db, as(CARA), {
			wordId: second,
			proposal: proposal('usu', { cyrillic: ['ус'] })
		});
		await changeEntry(
			db,
			{
				type: 'word.edit',
				actor: OWNER,
				id: first,
				doc: word('aγula', { cyrillic: ['уул', 'уулаа'] })
			},
			LATER
		);
		expect(await listed()).toEqual({
			1: { ...NOTHING_SAID, added: ['уулаа'] },
			2: { ...NOTHING_SAID, added: ['ус'], removed: ['уул'] }
		});
	});

	it('tells an entry brought back from one that stays as it is', async () => {
		const id = await seed(db, word('aγula', { status: 'rejected', reviews: [review()] }));
		await openSuggestion(db, as(CARA), { wordId: id, proposal: proposal('aγula') });
		const [item] = (await listSuggestions(db, {})).items;
		expect((await changesIn(db, [item]))[1]).toEqual({ ...NOTHING_SAID, restores: true });
		const live = await seed(db, word('usu', { cyrillic: ['ус'] }));
		const same = { ...item, wordId: live, proposal: proposal('usu', { cyrillic: ['ус'] }) };
		expect((await changesIn(db, [same]))[1]).toEqual({ ...NOTHING_SAID, nothing: true });
	});

	it('gives the other spellings of a new word, and the words a split takes with it', async () => {
		await openSuggestion(db, as(CARA), {
			proposal: proposal('aγula', { cyrillic: ['уул', 'агуул'] })
		});
		const [item] = (await listSuggestions(db, {})).items;
		expect((await changesIn(db, [item]))[1]).toEqual({ ...NOTHING_SAID, added: ['агуул'] });
		const parts = {
			keep: proposal('aγula'),
			into: proposal('aγula', { cyrillic: ['агуул', 'уулаа'] })
		};
		expect((await changesIn(db, [{ ...item, kind: 'split', proposal: parts }]))[1]).toEqual({
			...NOTHING_SAID,
			added: ['агуул', 'уулаа']
		});
	});
});
