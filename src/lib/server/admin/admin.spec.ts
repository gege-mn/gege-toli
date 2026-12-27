import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { first } from '../db.ts';
import { editEntry, planDigest, planRollback } from '../editorial/index.ts';
import {
	as,
	at,
	CARA,
	CARL,
	ED,
	EVE,
	fails,
	NEW,
	OWNER,
	proposal,
	reset,
	REV,
	seed,
	word
} from '../editorial/test/fixtures.ts';
import { setUserName } from '../auth/store.ts';
import { freshDb } from '../test/db.ts';
import { abilities, NONE, type Subject } from './abilities.ts';
import { ulaanbaatarField, ulaanbaatarTime } from '#lib/admin/time.ts';
import { asNumber, overview, personDetail, searchPeople } from './people.ts';
import { ownerRecoverySql, resetPasskeys, setVerified } from './recovery.ts';
import { openSeal, SEAL_MINUTES, sealPlan } from './seal.ts';

let db: D1Database;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	await db.batch(
		['passkeys', 'sessions', 'challenges', 'passkey_resets'].map((t) =>
			db.prepare(`DELETE FROM ${t}`)
		)
	);
});

const NOW = '2026-11-28T12:00:00.000Z';

/** Two passkeys, a session and a challenge for each of these people. */
async function keys(...ids: number[]) {
	await db.batch(
		ids.flatMap((id) => [
			db
				.prepare(
					"INSERT INTO passkeys (id, user_id, public_key, counter, created_at) VALUES (?, ?, 'k', 0, ?)"
				)
				.bind(`a${id}`, id, NOW),
			db
				.prepare(
					"INSERT INTO passkeys (id, user_id, public_key, counter, created_at) VALUES (?, ?, 'k', 0, ?)"
				)
				.bind(`b${id}`, id, NOW),
			db
				.prepare(
					'INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at) VALUES (?, ?, ?, ?, ?)'
				)
				.bind(`s${id}`, id, NOW, '2027-01-01T00:00:00.000Z', NOW),
			db
				.prepare(
					"INSERT INTO challenges (id, user_id, challenge, purpose, expires_at) VALUES (?, ?, 'c', 'authenticate', ?)"
				)
				.bind(`c${id}`, id, '2027-01-01T00:00:00.000Z')
		])
	);
}

const left = async (table: string, id: number) =>
	(await first<{ n: number }>(db, `SELECT COUNT(*) AS n FROM ${table} WHERE user_id = ?`, id))!.n;

describe('the rollback seal', () => {
	const f = {
		viewer: ED,
		of: EVE,
		from: '2026-11-27T00:00:00.000Z',
		to: '2026-11-28T00:00:00.000Z'
	};
	const plan = async () => planRollback(db, as(ED), { ...f, reason: '' });

	it('opens for the same session, person and window, while it is recent', async () => {
		const p = await plan();
		const now = new Date(NOW);
		const seal = await sealPlan('tok', f, p, now);
		expect(await openSeal('tok', seal, f, now)).toEqual({ ok: true, digest: await planDigest(p) });
		const later = new Date(now.getTime() + (SEAL_MINUTES - 1) * 60_000);
		expect((await openSeal('tok', seal, f, later)).ok).toBe(true);
	});

	it('refuses another session, other parameters, a changed digest, or nonsense', async () => {
		const p = await plan();
		const now = new Date(NOW);
		const seal = await sealPlan('tok', f, p, now);
		const why = async (s: unknown, secret = 'tok', g = f) =>
			((await openSeal(secret, s, g, now)) as { why?: string }).why;
		expect(await why(seal, 'other')).toBe('tampered');
		expect(await why(seal, 'tok', { ...f, of: CARA })).toBe('tampered');
		expect(await why(seal, 'tok', { ...f, viewer: EVE })).toBe('tampered');
		expect(await why(seal, 'tok', { ...f, to: '2026-11-29T00:00:00.000Z' })).toBe('tampered');
		const [issued, digest, sig] = seal.split('.');
		const flipped = (digest[0] === '0' ? '1' : '0') + digest.slice(1);
		expect(await why(`${issued}.${flipped}.${sig}`)).toBe('tampered');
		expect(await why(`${Number(issued) + 1}.${digest}.${sig}`)).toBe('tampered');
		expect(await why('')).toBe('tampered');
		expect(await why(undefined)).toBe('tampered');
		expect(await why('1.2.3')).toBe('tampered');
	});

	it('expires, and is never from the future', async () => {
		const p = await plan();
		const now = new Date(NOW);
		const seal = await sealPlan('tok', f, p, now);
		const after = new Date(now.getTime() + (SEAL_MINUTES + 1) * 60_000);
		expect(await openSeal('tok', seal, f, after)).toEqual({ ok: false, why: 'expired' });
		const before = new Date(now.getTime() - 60_000);
		expect(await openSeal('tok', seal, f, before)).toEqual({ ok: false, why: 'expired' });
	});

	it('changes its digest when the plan does', async () => {
		const id = await seed(db, word('aγula'));
		const a = await planDigest(await plan());
		await editEntry(
			db,
			as(EVE),
			id,
			{ proposal: proposal('aγula', { pos: ['noun'] }), confirm: true, reason: 'r', version: 1 },
			at('2026-11-27T10:00:00.000Z')
		);
		const b = await planDigest(await plan());
		expect(b).not.toBe(a);
		expect(await planDigest(await plan())).toBe(b);
	});
});

describe('form fields', () => {
	it('reads a typed time as Ulaanbaatar’s and keeps a time with a zone in its own', () => {
		expect(ulaanbaatarTime('2026-11-28T10:00')).toBe('2026-11-28T02:00:00.000Z');
		expect(ulaanbaatarTime('2026-11-28 10:00:30')).toBe('2026-11-28T02:00:30.000Z');
		expect(ulaanbaatarTime('2026-11-28')).toBe('2026-11-27T16:00:00.000Z');
		expect(ulaanbaatarTime('2026-11-28T10:00Z')).toBe('2026-11-28T10:00:00.000Z');
		expect(ulaanbaatarTime('2026-11-28T10:00+09:00')).toBe('2026-11-28T01:00:00.000Z');
		for (const bad of ['', 'yesterday', '2026-13-40T10:00', 10, null, "2026-11-28T10:00'"]) {
			expect(ulaanbaatarTime(bad)).toBeNull();
		}
	});

	it('shows a moment in a datetime field as Ulaanbaatar’s', () => {
		expect(ulaanbaatarField('2026-11-28T02:00:00.000Z')).toBe('2026-11-28T10:00');
		expect(ulaanbaatarField('2026-11-27T20:30:00.000Z')).toBe('2026-11-28T04:30');
		expect(ulaanbaatarTime(ulaanbaatarField('2026-11-28T02:00:00.000Z'))).toBe(
			'2026-11-28T02:00:00.000Z'
		);
	});

	it('reads a contributor number however it is typed', () => {
		expect(asNumber('№ 12')).toBe(12);
		expect(asNumber('#7')).toBe(7);
		expect(asNumber('No. 4')).toBe(4);
		expect(asNumber('Бат')).toBeNull();
	});
});

describe('abilities', () => {
	const person = (id: number, over: Partial<Subject> = {}): Subject => ({
		id,
		role: as(id).role,
		blocked: false,
		deleted: false,
		verified: false,
		named: true,
		passkeys: 1,
		asksName: false,
		...over
	});
	const none = { next: null } as const;

	it('gives nothing on oneself, the owner, a deleted account, or before setup', () => {
		expect(abilities(as(ED), person(ED), null, none)).toEqual(NONE);
		expect(abilities(as(ED), person(OWNER), null, none)).toEqual(NONE);
		expect(abilities(as(ED), person(CARA, { deleted: true }), null, none)).toEqual(NONE);
		expect(abilities(as(ED, { ready: false }), person(CARA), null, none)).toEqual(NONE);
	});

	it('lets an editor promote, demote and block one below, and ask a second for an editor', () => {
		const cara = abilities(as(ED), person(CARA), null, {
			next: 'reviewer',
			eligible: false,
			unmet: ['accepted', 'days']
		});
		expect(cara.promote).toEqual({
			to: 'reviewer',
			mode: 'direct',
			eligible: false,
			unmet: ['accepted', 'days']
		});
		expect(cara.demote).toBeNull();
		expect(cara.block).toEqual({ mode: 'direct' });
		expect(cara.setRole).toBeNull();
		expect(cara.clearPasskeys).toBe(true);
		expect(cara.verify).toBe(true);

		const rev = abilities(as(ED), person(REV), null, { next: 'editor', eligible: true, unmet: [] });
		expect(rev.promote).toEqual({ to: 'editor', mode: 'request', eligible: true, unmet: [] });
		expect(rev.demote).toEqual({ to: ['contributor'], mode: 'direct' });

		const eve = abilities(as(ED), person(EVE), null, none);
		expect(eve.promote).toBeNull();
		expect(eve.demote).toEqual({ to: ['contributor', 'reviewer'], mode: 'request' });
		expect(eve.block).toEqual({ mode: 'request' });
		expect(eve.clearPasskeys).toBe(false);
	});

	it('lets the owner do it all alone, set any role, and clear an editor’s passkeys', () => {
		const eve = abilities(as(OWNER), person(EVE), null, none);
		expect(eve.demote?.mode).toBe('direct');
		expect(eve.block?.mode).toBe('direct');
		expect(eve.setRole).toEqual(['contributor', 'reviewer']);
		expect(eve.clearPasskeys).toBe(true);
		const cara = abilities(as(OWNER), person(CARA), null, {
			next: 'reviewer',
			eligible: false,
			unmet: ['days']
		});
		expect(cara.promote).toEqual({ to: 'reviewer', mode: 'direct', eligible: true, unmet: [] });
	});

	it('gives a reviewer nothing to do to people', () => {
		const a = abilities(as(REV), person(CARA), null, none);
		expect([a.promote, a.demote, a.block, a.setRole, a.agree, a.cancel]).toEqual([
			null,
			null,
			null,
			null,
			null,
			null
		]);
		expect([a.clearPasskeys, a.verify, a.rollback]).toEqual([false, false, false]);
	});

	it('offers the name check of someone who has given a name', () => {
		const verify = (over: Partial<Subject>) =>
			abilities(as(ED), person(CARA, over), null, none).verify;
		expect(verify({})).toBe(true);
		expect(verify({ verified: true })).toBe(false);
		expect(verify({ named: false })).toBe(false);
	});

	it('offers the open request to a second editor to agree, and to its first to withdraw', () => {
		const request = {
			id: 9,
			subject: REV,
			action: 'make-editor',
			fromRole: 'reviewer',
			toRole: 'editor',
			firstBy: ED,
			reason: 'r',
			createdAt: NOW
		} as const;
		const eligible = { next: 'editor' as const, eligible: true, unmet: [] };
		const mine = abilities(as(ED), person(REV), request as never, eligible);
		expect(mine.agree).toBeNull();
		expect(mine.cancel).toEqual({ request, own: true });
		// While it waits, nothing else that needs a second editor is offered.
		expect(mine.promote).toBeNull();
		const eve = abilities(as(EVE), person(REV), request as never, eligible);
		expect(eve.agree).toEqual(request);
		expect(eve.cancel).toEqual({ request, own: false });
		const moved = abilities(as(EVE), person(REV, { role: 'contributor' }), request as never, none);
		expect(moved.agree).toBeNull();
	});
});

describe('clearing passkeys', () => {
	it('removes them, ends the sessions, and logs who and why, privately', async () => {
		await keys(CARA, CARL);
		expect(await resetPasskeys(db, as(ED), CARA, { reason: 'asked from her address' })).toEqual({
			removed: 2
		});
		for (const t of ['passkeys', 'sessions', 'challenges']) expect(await left(t, CARA)).toBe(0);
		expect(await left('passkeys', CARL)).toBe(2);
		expect(await first(db, 'SELECT subject, actor, reason, removed FROM passkey_resets')).toEqual({
			subject: CARA,
			actor: ED,
			reason: 'asked from her address',
			removed: 2
		});
		expect(await first(db, 'SELECT COUNT(*) AS n FROM events')).toEqual({ n: 0 });
	});

	it('is the owner’s alone for an editor, never a reviewer’s, and takes a reason', async () => {
		await keys(EVE);
		expect((await fails(resetPasskeys(db, as(ED), EVE, { reason: 'r' }))).code).toBe('forbidden');
		expect((await fails(resetPasskeys(db, as(REV), CARA, { reason: 'r' }))).code).toBe('forbidden');
		expect((await fails(resetPasskeys(db, as(ED), CARA, { reason: ' ' }))).code).toBe('invalid');
		expect((await fails(resetPasskeys(db, as(ED), 99, { reason: 'r' }))).code).toBe('not-found');
		expect((await fails(resetPasskeys(db, as(ED), ED, { reason: 'r' }))).code).toBe('forbidden');
		expect(
			(await fails(resetPasskeys(db, as(ED, { passkeyFresh: false }), CARA, { reason: 'r' }))).code
		).toBe('forbidden');
		expect(await resetPasskeys(db, as(OWNER), EVE, { reason: 'r' })).toEqual({ removed: 2 });
	});
});

describe('the name someone asks for', () => {
	it('is for another editor or the owner to decide', () => {
		const subject: Subject = {
			id: ED,
			role: 'editor',
			blocked: false,
			deleted: false,
			verified: true,
			named: true,
			passkeys: 1,
			asksName: true
		};
		const may = (user: Parameters<typeof abilities>[0], over: Partial<Subject> = {}) =>
			abilities(user, { ...subject, ...over }, null, { next: null }).decideName;
		expect(may(as(EVE))).toBe(true);
		expect(may(as(OWNER))).toBe(true);
		expect(may(as(ED))).toBe(false);
		expect(may(as(REV))).toBe(false);
		expect(may(as(EVE), { asksName: false })).toBe(false);
	});
});

describe('the legal name check', () => {
	const stored = async (id: number) =>
		(await first<{ name: string }>(db, 'SELECT name FROM users WHERE id = ?', id))!.name;
	let name: string;
	beforeEach(async () => (name = await stored(REV)));

	it('is marked and withdrawn by an editor, and makes an editor possible', async () => {
		await setVerified(db, as(ED), REV, name, at(NOW));
		expect(await first(db, 'SELECT verified FROM users WHERE id = ?', REV)).toEqual({
			verified: JSON.stringify({ by: ED, at: NOW })
		});
		expect((await fails(setVerified(db, as(EVE), REV, name))).code).toBe('unchanged');
		expect((await personDetail(db, REV, new Date(NOW)))?.person.verified).toEqual({
			by: ED,
			at: NOW
		});
		await setVerified(db, as(EVE), REV, null);
		expect((await fails(setVerified(db, as(EVE), REV, null))).code).toBe('unchanged');
	});

	it('is of the name the editor compared, and of no other', async () => {
		await setUserName(db, REV, { bichig: { given: toScript('bolud'), father: toScript('dorji') } });
		for (const other of [name, '', 'null'])
			expect((await fails(setVerified(db, as(ED), REV, other))).code).toBe('stale');
		expect((await personDetail(db, REV, new Date(NOW)))?.person.verified).toBeNull();
		// Someone who has given none has none to check.
		expect((await fails(setVerified(db, as(ED), NEW, 'null'))).code).toBe('stale');
	});

	it('is not a reviewer’s, and not on oneself or the owner', async () => {
		expect((await fails(setVerified(db, as(REV), CARA, name))).code).toBe('forbidden');
		expect((await fails(setVerified(db, as(ED), ED, name))).code).toBe('forbidden');
		expect((await fails(setVerified(db, as(ED), OWNER, name))).code).toBe('forbidden');
	});
});

describe('owner:recover', () => {
	const run = (at = NOW) => db.batch(ownerRecoverySql(at).map((sql) => db.prepare(sql)));

	it('clears the owner’s passkeys, sessions and challenges, and no one else’s', async () => {
		await keys(OWNER, ED);
		await run();
		for (const t of ['passkeys', 'sessions', 'challenges']) {
			expect(await left(t, OWNER)).toBe(0);
			expect(await left(t, ED)).toBe(t === 'passkeys' ? 2 : 1);
		}
		expect(
			await first(db, 'SELECT subject, actor, reason, removed, at FROM passkey_resets')
		).toEqual({ subject: OWNER, actor: OWNER, reason: 'owner:recover', removed: 2, at: NOW });
	});

	it('does nothing, and logs nothing, when contributor 1 is not the owner', async () => {
		await keys(OWNER);
		await db.prepare("UPDATE users SET role = 'editor' WHERE id = ?").bind(OWNER).run();
		await run();
		expect(await left('passkeys', OWNER)).toBe(2);
		expect(await first(db, 'SELECT COUNT(*) AS n FROM passkey_resets')).toEqual({ n: 0 });
	});

	it('takes only a time', () => {
		expect(() => ownerRecoverySql("2026-11-28T00:00:00Z'); DROP TABLE users; --")).toThrow();
		expect(() => ownerRecoverySql('soon')).toThrow();
	});
});

describe('people', () => {
	beforeEach(async () => {
		const name = (given: string, father: string) =>
			JSON.stringify({
				bichig: { given: toScript('saran'), father: toScript('dorji') },
				cyrillic: { given, father }
			});
		await db
			.prepare('UPDATE users SET name = ? WHERE id = ?')
			.bind(name('Сараа', 'Дорж'), CARA)
			.run();
		await db
			.prepare("UPDATE users SET blocked_at = ?, blocked_reason = 'spam' WHERE id = ?")
			.bind(NOW, NEW)
			.run();
	});

	it('finds a person by number, or by any part of a name in any casing', async () => {
		const ids = async (q: string) => (await searchPeople(db, { q })).items.map((p) => p.id);
		expect(await ids('№ 5')).toEqual([CARA]);
		expect(await ids('сараа')).toEqual([CARA]);
		expect(await ids('СА')).toEqual([CARA]);
		expect(await ids('са')).toEqual([CARA]);
		expect(await ids('%')).toEqual([]);
		expect((await ids(toScript('bayar'))).length).toBe(5);
	});

	it('filters by role and by block, newest first, without addresses', async () => {
		const p = await searchPeople(db, { role: 'editor' });
		expect(p.items.map((x) => x.id)).toEqual([EVE, ED]);
		expect(Object.keys(p.items[0])).not.toContain('email');
		const blocked = await searchPeople(db, { blocked: true });
		expect(blocked.items.map((x) => [x.id, x.blockedReason])).toEqual([[NEW, 'spam']]);
		expect((await searchPeople(db, { blocked: false })).items).toHaveLength(6);
		const paged = await searchPeople(db, {}, { limit: 3 });
		expect(paged.items.map((x) => x.id)).toEqual([7, 6, 5]);
		expect(
			(await searchPeople(db, {}, { before: paged.next, limit: 3 })).items.map((x) => x.id)
		).toEqual([4, 3, 2]);
	});

	it('counts people by role, and the blocked', async () => {
		const ed = await overview(db, ED, new Date(NOW));
		expect(ed.people).toEqual({
			owner: 1,
			editor: 2,
			reviewer: 1,
			contributor: 3,
			total: 7,
			blocked: 1
		});
		expect(ed.awaiting).toEqual([]);
	});
});
