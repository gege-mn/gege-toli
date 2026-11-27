import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { first, insertRows } from '../db.ts';
import { eventsBySubject } from '../events.ts';
import { freshDb } from '../test/db.ts';
import {
	agreeRequest,
	block,
	blockHistory,
	cancelRequest,
	demote,
	listPeople,
	openRequests,
	promote,
	setRole,
	unblock
} from './people.ts';
import { contributorStats, profileStats, promotionCandidates, recentWork } from './stats.ts';
import { openSuggestion } from './suggestions.ts';
import { vote, addComment } from './discussion.ts';
import {
	as,
	at,
	CARA,
	CARL,
	chainOk,
	count,
	ED,
	EVE,
	fails,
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

const roleOf = async (id: number) =>
	(await first<{ role: string }>(db, 'SELECT role FROM users WHERE id = ?', id))?.role;

/** `accepted` accepted and `rejected` rejected suggestions by `actor`, opened on `since`. */
async function track(actor: number, accepted: number, rejected: number, since: string, from = 0) {
	const rows = [
		...Array.from({ length: accepted }, () => 'accepted'),
		...Array.from({ length: rejected }, () => 'rejected')
	].map((state, i) => [1000 * actor + from + i, 'new', actor, '{}', state, since, since]);
	await db.batch(
		insertRows(
			db,
			'suggestions',
			['id', 'kind', 'actor', 'proposal', 'state', 'created_at', 'updated_at'],
			rows
		)
	);
}

describe('promote to reviewer', () => {
	it('needs one editor and the thresholds', async () => {
		await track(CARA, 49, 0, '2026-01-01T00:00:00.000Z');
		const out = await fails(promote(db, as(ED), CARA));
		expect(out).toEqual({ code: 'forbidden', problems: ['not yet eligible: accepted'] });
		await track(CARA, 1, 0, '2026-03-01T00:00:00.000Z', 49);
		const done = await promote(db, as(ED), CARA, { reason: 'fifty good ones' });
		expect(done).toMatchObject({ state: 'applied', from: 'contributor', to: 'reviewer' });
		if (done.state !== 'applied') return;
		expect(done.event).toMatchObject({
			type: 'role.change',
			actor: ED,
			subject: CARA,
			data: { from: 'contributor', to: 'reviewer' },
			reason: 'fifty good ones'
		});
		expect(await roleOf(CARA)).toBe('reviewer');
		await chainOk(db);
	});

	it('weighs the share accepted and the time since the first', async () => {
		await track(CARA, 50, 10, '2026-01-01T00:00:00.000Z');
		expect((await fails(promote(db, as(ED), CARA))).problems).toEqual(['not yet eligible: share']);
		await track(CARL, 50, 0, new Date().toISOString());
		expect((await fails(promote(db, as(ED), CARL))).problems).toEqual(['not yet eligible: days']);
	});

	it('is the owner’s to give without the thresholds', async () => {
		expect((await promote(db, as(OWNER), CARA)).state).toBe('applied');
	});

	it('is not a reviewer’s to give, nor anyone’s to themselves or the blocked', async () => {
		expect((await fails(promote(db, as(REV), CARA))).code).toBe('forbidden');
		expect((await fails(promote(db, as(ED, { passkeyFresh: false }), CARA))).code).toBe(
			'forbidden'
		);
		expect((await fails(promote(db, as(OWNER), OWNER))).code).toBe('forbidden');
		expect((await fails(promote(db, as(ED), ED))).code).toBe('forbidden');
		expect((await fails(promote(db, as(OWNER), EVE))).code).toBe('forbidden');
		await db.prepare("UPDATE users SET blocked_at = 'x' WHERE id = ?").bind(CARA).run();
		expect((await fails(promote(db, as(OWNER), CARA))).code).toBe('state');
		expect((await fails(promote(db, as(OWNER), 99))).code).toBe('not-found');
	});
});

describe('make an editor', () => {
	const ready = async () => {
		await setRole(db, as(OWNER), CARA, { to: 'reviewer' }, at('2026-01-01T00:00:00.000Z'));
		await db.prepare("UPDATE users SET verified = '{}' WHERE id = ?").bind(CARA).run();
	};

	it('waits for a second editor, who agrees by taking the same action', async () => {
		await ready();
		const asked = await promote(db, as(ED), CARA, { reason: 'trusted' });
		expect(asked.state).toBe('requested');
		expect(await roleOf(CARA)).toBe('reviewer');
		const [req] = await openRequests(db);
		expect(req).toMatchObject({
			subject: CARA,
			action: 'make-editor',
			fromRole: 'reviewer',
			toRole: 'editor',
			firstBy: ED,
			reason: 'trusted'
		});
		expect(await count(db, 'events')).toBe(1);

		expect((await fails(promote(db, as(ED), CARA))).code).toBe('same-editor');
		expect((await fails(agreeRequest(db, as(ED), req.id))).code).toBe('same-editor');

		const done = await promote(db, as(EVE), CARA);
		expect(done).toMatchObject({ state: 'applied', from: 'reviewer', to: 'editor' });
		if (done.state !== 'applied') return;
		expect(done.event).toMatchObject({
			actor: EVE,
			subject: CARA,
			data: { from: 'reviewer', to: 'editor', first: ED },
			reason: 'trusted'
		});
		expect(await roleOf(CARA)).toBe('editor');
		expect(await openRequests(db)).toEqual([]);
		expect(
			await first(db, 'SELECT state, second_by FROM role_requests WHERE id = ?', req.id)
		).toEqual({ state: 'done', second_by: EVE });
		await chainOk(db);
	});

	it('takes the agreement through the request as well', async () => {
		await ready();
		const asked = await promote(db, as(ED), CARA);
		if (asked.state !== 'requested') throw new Error('not requested');
		expect((await agreeRequest(db, as(OWNER), asked.requestId)).state).toBe('applied');
		expect((await fails(agreeRequest(db, as(EVE), asked.requestId))).code).toBe('state');
		expect((await fails(agreeRequest(db, as(EVE), 99))).code).toBe('not-found');
	});

	it('credits the editor who asked when the owner agrees', async () => {
		await ready();
		const asked = await promote(db, as(ED), CARA, { reason: 'trusted' });
		if (asked.state !== 'requested') throw new Error('not requested');
		const done = await agreeRequest(db, as(OWNER), asked.requestId);
		if (done.state !== 'applied') throw new Error('not applied');
		expect(done.event).toMatchObject({
			actor: OWNER,
			data: { from: 'reviewer', to: 'editor', first: ED },
			reason: 'trusted'
		});
		expect(
			await first(db, 'SELECT state, second_by FROM role_requests WHERE id = ?', asked.requestId)
		).toEqual({ state: 'done', second_by: OWNER });
		await chainOk(db);
	});

	it('carries out the request when the owner takes the same action', async () => {
		await ready();
		const asked = await promote(db, as(ED), CARA, { reason: 'trusted' });
		if (asked.state !== 'requested') throw new Error('not requested');
		const done = await promote(db, as(OWNER), CARA);
		if (done.state !== 'applied') throw new Error('not applied');
		expect(done.event.data).toEqual({ from: 'reviewer', to: 'editor', first: ED });
		expect(
			await first(db, 'SELECT state FROM role_requests WHERE id = ?', asked.requestId)
		).toEqual({ state: 'done' });
	});

	it('needs half a year as reviewer and a checked name, unless the owner does it', async () => {
		await setRole(db, as(OWNER), CARA, { to: 'reviewer' });
		expect((await fails(promote(db, as(ED), CARA))).problems).toEqual([
			'not yet eligible: days-as-reviewer, verified'
		]);
		expect((await promote(db, as(OWNER), CARA)).state).toBe('applied');
		expect(await roleOf(CARA)).toBe('editor');
	});

	it('can be withdrawn by the editor who asked, or declined by another', async () => {
		await ready();
		const a = await promote(db, as(ED), CARA);
		if (a.state !== 'requested') throw new Error('not requested');
		await cancelRequest(db, as(ED), a.requestId);
		expect((await fails(cancelRequest(db, as(ED), a.requestId))).code).toBe('state');
		const b = await promote(db, as(ED), CARA);
		if (b.state !== 'requested') throw new Error('not requested');
		expect((await fails(cancelRequest(db, as(REV), b.requestId))).code).toBe('forbidden');
		await cancelRequest(db, as(EVE), b.requestId);
		expect(await openRequests(db)).toEqual([]);
		expect(await roleOf(CARA)).toBe('reviewer');
	});

	it('is never cancelled by the person it is about', async () => {
		await setRole(db, as(OWNER), EVE, { to: 'reviewer' });
		await setRole(db, as(OWNER), CARA, { to: 'editor' });
		const asked = await demote(db, as(ED), CARA, { reason: 'inactive' });
		if (asked.state !== 'requested') throw new Error('not requested');
		expect(await fails(cancelRequest(db, as(CARA), asked.requestId))).toEqual({
			code: 'forbidden',
			problems: ['not a request about you']
		});
		expect((await fails(agreeRequest(db, as(CARA), asked.requestId))).code).toBe('forbidden');
		expect((await openRequests(db)).map((r) => r.id)).toEqual([asked.requestId]);
		expect((await fails(cancelRequest(db, as(CARA), 99))).code).toBe('not-found');
	});

	it('is void when the person’s role changed meanwhile', async () => {
		await ready();
		await promote(db, as(ED), CARA);
		await demote(db, as(EVE), CARA, { reason: 'not yet' });
		expect(await roleOf(CARA)).toBe('contributor');
		expect(await openRequests(db)).toEqual([]);
		expect(await first(db, 'SELECT state FROM role_requests')).toEqual({ state: 'cancelled' });
	});

	it('refuses a second whose first is no longer an editor', async () => {
		await ready();
		await promote(db, as(ED), CARA);
		await db.prepare("UPDATE users SET role = 'reviewer' WHERE id = ?").bind(ED).run();
		expect((await fails(promote(db, as(EVE), CARA))).code).toBe('state');
	});

	it('refuses a second whose first was blocked or deleted their account, keeping the role', async () => {
		await ready();
		const asked = await promote(db, as(ED), CARA);
		if (asked.state !== 'requested') throw new Error('not requested');
		await db.prepare('UPDATE users SET email = NULL WHERE id = ?').bind(ED).run();
		expect((await fails(promote(db, as(EVE), CARA))).code).toBe('state');
		expect((await fails(agreeRequest(db, as(EVE), asked.requestId))).code).toBe('state');
		await db
			.prepare(
				"UPDATE users SET email = 'back@example.test', blocked_at = '2026-11-02' WHERE id = ?"
			)
			.bind(ED)
			.run();
		expect((await fails(agreeRequest(db, as(EVE), asked.requestId))).code).toBe('state');
		expect(await roleOf(CARA)).toBe('reviewer');
		await cancelRequest(db, as(EVE), asked.requestId);
	});
});

describe('demote', () => {
	it('takes a reviewer down by one editor, one step by default', async () => {
		await setRole(db, as(OWNER), CARA, { to: 'reviewer' });
		const out = await demote(db, as(ED), CARA, { reason: 'inactive' });
		expect(out).toMatchObject({ state: 'applied', from: 'reviewer', to: 'contributor' });
	});

	it('takes an editor down only with a second editor', async () => {
		const out = await demote(db, as(ED), EVE, { to: 'contributor', reason: 'r' });
		expect(out.state).toBe('requested');
		expect(await roleOf(EVE)).toBe('editor');
		await setRole(db, as(OWNER), REV, { to: 'editor' });
		// One request per person: another step, or another action, waits until it is closed.
		expect((await fails(demote(db, as(REV), EVE, { to: 'reviewer' }))).code).toBe('state');
		expect((await fails(block(db, as(REV), EVE, { reason: 'r' }))).code).toBe('state');
		expect((await demote(db, as(REV), EVE, { to: 'contributor' })).state).toBe('applied');
		expect(await roleOf(EVE)).toBe('contributor');
	});

	it('lets the owner demote an editor alone, and refuses what is not below', async () => {
		expect((await demote(db, as(OWNER), EVE)).state).toBe('applied');
		expect(await roleOf(EVE)).toBe('reviewer');
		expect((await fails(demote(db, as(OWNER), EVE, { to: 'reviewer' }))).code).toBe('invalid');
		expect((await fails(demote(db, as(ED), CARA))).code).toBe('forbidden');
		expect((await fails(demote(db, as(ED), OWNER))).code).toBe('forbidden');
		expect((await fails(demote(db, as(ED), ED))).code).toBe('forbidden');
	});
});

describe('setRole', () => {
	it('is the owner’s alone, to any role but owner', async () => {
		expect((await fails(setRole(db, as(ED), CARA, { to: 'reviewer' }))).code).toBe('forbidden');
		expect((await fails(setRole(db, as(OWNER), CARA, { to: 'owner' }))).code).toBe('invalid');
		expect((await fails(setRole(db, as(OWNER), CARA, { to: 'contributor' }))).code).toBe(
			'unchanged'
		);
		const out = await setRole(db, as(OWNER), CARA, { to: 'editor', reason: 'founding editor' });
		expect(out).toMatchObject({ state: 'applied', from: 'contributor', to: 'editor' });
		expect((await eventsBySubject(db, CARA)).items.map((e) => e.data)).toEqual([
			{ from: 'contributor', to: 'editor' }
		]);
	});
});

describe('block', () => {
	it('blocks a contributor with a reason, by one editor, off the log', async () => {
		expect(await fails(block(db, as(ED), CARA, { reason: '' }))).toEqual({
			code: 'invalid',
			problems: ['reason is required']
		});
		expect(await block(db, as(ED), CARA, { reason: 'spam' })).toEqual({ state: 'blocked' });
		expect(await first(db, 'SELECT blocked_reason FROM users WHERE id = ?', CARA)).toEqual({
			blocked_reason: 'spam'
		});
		expect(
			(await fails(openSuggestion(db, as(CARA), { proposal: proposal('aγula') }))).problems
		).toEqual(['blocked']);
		expect((await fails(block(db, as(EVE), CARA, { reason: 'again' }))).code).toBe('unchanged');
		expect(await unblock(db, as(EVE), CARA)).toEqual({ state: 'unblocked' });
		expect((await openSuggestion(db, as(CARA), { proposal: proposal('aγula') })).state).toBe(
			'open'
		);
		expect((await blockHistory(db, CARA)).map((b) => [b.action, b.actor, b.reason])).toEqual([
			['block', ED, 'spam'],
			['unblock', EVE, null]
		]);
		expect((await fails(unblock(db, as(EVE), CARA))).code).toBe('unchanged');
		expect(await count(db, 'events')).toBe(1);
	});

	it('blocks and unblocks an editor only with a second editor', async () => {
		expect((await block(db, as(ED), EVE, { reason: 'rogue' })).state).toBe('requested');
		expect((await fails(block(db, as(ED), EVE, { reason: 'rogue' }))).code).toBe('same-editor');
		await setRole(db, as(OWNER), REV, { to: 'editor' });
		expect((await block(db, as(REV), EVE, { reason: 'agreed' })).state).toBe('blocked');
		expect((await blockHistory(db, EVE))[0]).toMatchObject({
			actor: REV,
			first_by: ED,
			reason: 'rogue'
		});
		expect((await unblock(db, as(ED), EVE)).state).toBe('requested');
		expect((await unblock(db, as(OWNER), EVE)).state).toBe('unblocked');
	});

	it('never blocks the owner or oneself, and not as a reviewer', async () => {
		expect((await fails(block(db, as(ED), OWNER, { reason: 'r' }))).code).toBe('forbidden');
		expect((await fails(block(db, as(ED), ED, { reason: 'r' }))).code).toBe('forbidden');
		expect((await fails(block(db, as(REV), CARA, { reason: 'r' }))).code).toBe('forbidden');
	});

	it('stops a blocked editor from acting at once', async () => {
		await block(db, as(OWNER), EVE, { reason: 'r' });
		expect((await fails(promote(db, as(EVE), CARA))).problems).toEqual(['blocked']);
	});
});

describe('listPeople', () => {
	it('pages people without their addresses, by role and block', async () => {
		await block(db, as(ED), CARL, { reason: 'spam' });
		const p = await listPeople(db, {}, { limit: 3 });
		expect(p.items.map((x) => x.id)).toEqual([7, 6, 5]);
		expect(Object.keys(p.items[0])).not.toContain('email');
		expect((await listPeople(db, { role: 'editor' })).items.map((x) => x.id)).toEqual([EVE, ED]);
		expect((await listPeople(db, { blocked: true })).items).toMatchObject([
			{ id: CARL, blockedReason: 'spam' }
		]);
	});
});

describe('stats', () => {
	it('counts a person’s work for their profile', async () => {
		const s = await openSuggestion(db, as(CARA), { proposal: proposal('aγula') });
		await track(CARA, 2, 1, '2026-02-01T00:00:00.000Z');
		await vote(
			db,
			as(CARA),
			(await openSuggestion(db, as(CARL), { proposal: proposal('dalai') })).id,
			1
		);
		await addComment(db, as(CARA), s.id, 'source: a book');
		expect(await profileStats(db, CARA)).toEqual({
			suggested: 4,
			open: 1,
			accepted: 2,
			rejected: 1,
			withdrawn: 0,
			votes: 1,
			comments: 1,
			decisions: 0,
			firstSuggestionAt: '2026-02-01T00:00:00.000Z'
		});
		const work = await recentWork(db, CARA);
		expect(work.suggestions.items[0].id).toBe(1000 * CARA + 2);
		expect(work.events.items.map((e) => e.type)).toEqual(['suggestion.open']);
	});

	it('finds who could be promoted, and what they lack', async () => {
		await track(CARA, 50, 0, '2026-01-01T00:00:00.000Z');
		await track(CARL, 50, 20, '2026-01-01T00:00:00.000Z');
		await setRole(db, as(OWNER), REV, { to: 'contributor' }, at('2025-12-01T00:00:00.000Z'));
		await setRole(db, as(OWNER), REV, { to: 'reviewer' }, at('2026-01-01T00:00:00.000Z'));
		const now = new Date('2026-12-01T00:00:00.000Z');
		const list = await promotionCandidates(db, now);
		expect(list.map((c) => [c.id, c.eligibility])).toEqual([
			[CARA, { next: 'reviewer', eligible: true, unmet: [] }],
			[REV, { next: 'editor', eligible: false, unmet: ['verified'] }],
			[CARL, { next: 'reviewer', eligible: false, unmet: ['share'] }]
		]);
		expect(await contributorStats(db, REV)).toMatchObject({ role: 'reviewer', verified: false });
		expect((await contributorStats(db, REV))?.reviewerSince).toBeTruthy();
		expect(await contributorStats(db, 99)).toBeNull();
	});
});
