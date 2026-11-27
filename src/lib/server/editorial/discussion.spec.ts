import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { all } from '../db.ts';
import { freshDb } from '../test/db.ts';
import { reject } from './decisions.ts';
import { addComment, hideComment, vote } from './discussion.ts';
import { getSuggestion, openSuggestion } from './suggestions.ts';
import {
	as,
	at,
	CARA,
	CARL,
	count,
	ED,
	EVE,
	exhaust,
	fails,
	NEW,
	OWNER,
	proposal,
	reset,
	REV
} from './test/fixtures.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(() => reset(db));

const open = async () => (await openSuggestion(db, as(CARA), { proposal: proposal('aγula') })).id;

describe('vote', () => {
	it('keeps one vote per person, changed or taken back, and appends no event', async () => {
		const id = await open();
		const events = await count(db, 'events');
		await vote(db, as(CARL), id, 1);
		await vote(db, as(REV), id, 1);
		await vote(db, as(CARL), id, -1);
		expect((await getSuggestion(db, as(CARL), id)).votes).toEqual({ up: 1, down: 1, mine: -1 });
		await vote(db, as(CARL), id, 0);
		await vote(db, as(CARL), id, 0);
		expect((await getSuggestion(db, as(CARL), id)).votes).toEqual({ up: 1, down: 0, mine: 0 });
		expect(await count(db, 'events')).toBe(events);
	});

	it('refuses one’s own suggestion, a decided one, a bad value and the not-ready', async () => {
		const id = await open();
		expect(await fails(vote(db, as(CARA), id, 1))).toEqual({
			code: 'forbidden',
			problems: ['not on your own suggestion']
		});
		expect((await fails(vote(db, as(CARL), id, 2 as 1))).code).toBe('invalid');
		expect((await fails(vote(db, as(NEW), id, 1))).code).toBe('forbidden');
		expect((await fails(vote(db, null, id, 1))).code).toBe('forbidden');
		expect((await fails(vote(db, as(CARL), 99, 1))).code).toBe('not-found');
		await reject(db, as(ED), id, { code: 'spam' });
		expect((await fails(vote(db, as(CARL), id, 1))).code).toBe('state');
		expect(await count(db, 'votes')).toBe(0);
	});
});

describe('comments', () => {
	it('keeps one comment when the same words are sent twice at once, and again later', async () => {
		const id = await open();
		const now = '2026-12-01T10:00:00.000Z';
		const [a, b] = await Promise.all([
			addComment(db, as(CARL), id, 'same words', at(now)),
			addComment(db, as(CARL), id, 'same words', at(now))
		]);
		expect(a.id).toBe(b.id);
		expect(await count(db, 'comments')).toBe(1);
		await addComment(db, as(CARL), id, 'same words', at('2026-12-01T10:11:00.000Z'));
		await addComment(db, as(REV), id, 'same words', at(now));
		expect(await count(db, 'comments')).toBe(3);
	});

	it('adds trimmed comments within the limit, on decided suggestions too', async () => {
		const id = await open();
		const c = await addComment(db, as(CARL), id, '  where is it written?  ');
		expect(c).toMatchObject({ suggestionId: id, actor: CARL, body: 'where is it written?' });
		expect((await fails(addComment(db, as(CARL), id, '   '))).problems).toEqual([
			'comment is required'
		]);
		// Only invisible characters (ZWJ, ZWSP, a byte-order mark, MVS, FVS1) is nothing to read.
		const unseen = String.fromCodePoint(0x200d, 0x200b, 0xfeff, 0x180e, 0x180b, 0x20);
		expect((await fails(addComment(db, as(CARL), id, unseen))).problems).toEqual([
			'comment is required'
		]);
		expect((await fails(addComment(db, as(CARL), id, 'ж'.repeat(2001)))).problems).toEqual([
			'comment is over 2000 characters'
		]);
		expect((await addComment(db, as(CARL), id, 'ж'.repeat(2000))).body).toHaveLength(2000);
		await reject(db, as(ED), id, { code: 'spam' });
		await addComment(db, as(CARA), id, 'it was not spam');
		expect((await fails(addComment(db, as(NEW), id, 'hi'))).code).toBe('forbidden');
		expect((await fails(addComment(db, as(CARL), 99, 'hi'))).code).toBe('not-found');
		expect((await getSuggestion(db, null, id)).comments).toHaveLength(3);
	});

	it('lets a reviewer hide and show a comment, but not the owner’s', async () => {
		const id = await open();
		const c = await addComment(db, as(CARL), id, 'buy now');
		expect((await fails(hideComment(db, as(CARA), c.id))).code).toBe('forbidden');
		await hideComment(db, as(REV), c.id);
		expect(await all(db, 'SELECT hidden_by FROM comments')).toEqual([{ hidden_by: REV }]);
		expect((await fails(hideComment(db, as(REV), c.id))).code).toBe('unchanged');
		await hideComment(db, as(ED), c.id, false);
		expect((await getSuggestion(db, null, id)).comments[0]).toMatchObject({
			body: 'buy now',
			hidden: false
		});
		const mine = await addComment(db, as(OWNER), id, 'noted');
		expect((await fails(hideComment(db, as(REV), mine.id))).code).toBe('forbidden');
		await hideComment(db, as(OWNER), mine.id);
		expect((await fails(hideComment(db, as(REV), 99))).code).toBe('not-found');
	});

	it('shows a hidden comment again only for someone of at least the hider’s role', async () => {
		const id = await open();
		const byEditor = await addComment(db, as(CARL), id, 'rude');
		await hideComment(db, as(ED), byEditor.id);
		expect(await fails(hideComment(db, as(REV), byEditor.id, false))).toEqual({
			code: 'forbidden',
			problems: ['shown again only by editor or above']
		});
		await hideComment(db, as(EVE), byEditor.id, false);

		const byOwner = await addComment(db, as(CARL), id, 'ruder');
		await hideComment(db, as(OWNER), byOwner.id);
		expect((await fails(hideComment(db, as(ED), byOwner.id, false))).code).toBe('forbidden');
		expect((await fails(hideComment(db, as(REV), byOwner.id, false))).code).toBe('forbidden');
		await hideComment(db, as(OWNER), byOwner.id, false);

		const byReviewer = await addComment(db, as(CARL), id, 'meh');
		await hideComment(db, as(REV), byReviewer.id);
		await hideComment(db, as(ED), byReviewer.id, false);
	});
});

describe('limits', () => {
	const now = '2026-12-01T10:20:00.000Z';

	it('stops a person commenting past the hourly limit', async () => {
		const id = await open();
		await exhaust(db, 'comment', CARL, now, 30);
		expect(await fails(addComment(db, as(CARL), id, 'one more', at(now)))).toEqual({
			code: 'limited',
			problems: ['too many (comment) for now']
		});
		expect(await count(db, 'comments')).toBe(0);
		await addComment(db, as(REV), id, 'fine', at(now));
	});

	it('stops a person voting past the hourly limit', async () => {
		const id = await open();
		await exhaust(db, 'vote', CARL, now, 300);
		expect((await fails(vote(db, as(CARL), id, 1, at(now)))).code).toBe('limited');
		expect(await count(db, 'votes')).toBe(0);
		await vote(db, as(CARL), id, 1, at('2026-12-01T11:00:00.000Z'));
		expect(await count(db, 'votes')).toBe(1);
	});

	it('counts each comment and vote', async () => {
		const id = await open();
		await addComment(db, as(CARL), id, 'a', at(now));
		await addComment(db, as(CARL), id, 'b', at(now));
		await vote(db, as(CARL), id, 1, at(now));
		expect(
			await all(db, "SELECT key, count FROM limits WHERE key NOT LIKE 'suggest:%' ORDER BY key")
		).toEqual([
			{ key: `comment:${CARL}:2026-12-01`, count: 2 },
			{ key: `comment:${CARL}:2026-12-01T10`, count: 2 },
			{ key: `vote:${CARL}:2026-12-01T10`, count: 1 }
		]);
	});
});
