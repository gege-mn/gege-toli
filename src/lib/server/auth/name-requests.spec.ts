import { toScript } from '@gege-mn/mongol-bichig';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { first } from '../db.ts';
import {
	as,
	at,
	CARA,
	count,
	ED,
	EVE,
	fails,
	OWNER,
	reset,
	REV
} from '../editorial/test/fixtures.ts';
import { freshDb } from '../test/db.ts';
import { cleanup } from './cleanup.ts';
import {
	acceptName,
	askForName,
	cleanNameRequests,
	declineName,
	nameLocked,
	nameRequestOf,
	openNameRequests,
	PROOF_MAX_BYTES,
	proofKey,
	proofType,
	withdrawName
} from './name-requests.ts';
import type { FullName } from './names.ts';
import { setUserName } from './store.ts';

const NOW = '2026-12-27T12:00:00.000Z';
const DAY = 24 * 60 * 60 * 1000;
const daysOn = (days: number) => new Date(Date.parse(NOW) + days * DAY);

const named = (given: string): FullName => ({
	bichig: { given: toScript(given), father: toScript('dorji') }
});
const OLD = named('bayar');
const NEW = named('bolud');

const bytes = (head: string, size = 64) => {
	const out = new Uint8Array(size);
	out.set([...head].map((c) => c.charCodeAt(0)));
	return out;
};
const PDF = '%PDF-1.7\n';
const JPEG = '\xff\xd8\xff\xe0';
const proof = (head = PDF, size?: number) => new File([bytes(head, size)], 'proof');

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());
beforeEach(async () => {
	await reset(db);
	for (const { key } of (await files.list()).objects) await files.delete(key);
	await check(ED);
});

/** Marks the person's name as checked by the owner. */
const check = (id: number) =>
	db
		.prepare('UPDATE users SET verified = ? WHERE id = ?')
		.bind(JSON.stringify({ by: OWNER, at: '2026-11-01T00:00:00.000Z' }), id)
		.run();

const person = async (id: number) => {
	const row = await first<{ name: string; verified: string | null }>(
		db,
		'SELECT name, verified FROM users WHERE id = ?',
		id
	);
	return {
		name: JSON.parse(row!.name) as FullName,
		verified: JSON.parse(row!.verified ?? 'null') as unknown
	};
};
const kept = async () => (await files.list()).objects.map((o) => o.key);

/** A request of ED's that waits, and its id. */
async function asked(name = NEW, when = NOW) {
	expect(await askForName(db, files, ED, name, proof(), at(when))).toEqual({ ok: true });
	return (await nameRequestOf(db, ED))!.id;
}

describe('proofType', () => {
	it('knows a file by its first bytes', () => {
		expect(proofType(bytes(JPEG))).toBe('image/jpeg');
		expect(proofType(bytes('\x89PNG\r\n\x1a\n'))).toBe('image/png');
		expect(proofType(bytes('RIFF\x10\n\0\0WEBPVP8 '))).toBe('image/webp');
		expect(proofType(bytes(PDF))).toBe('application/pdf');
	});

	it('takes nothing a browser could run or not show', () => {
		for (const head of [
			'<!doctype html>',
			'<svg xmlns="',
			'GIF89a',
			'\0\0\0\x18ftypheic',
			'PK',
			''
		])
			expect(proofType(bytes(head))).toBeNull();
		expect(proofType(new Uint8Array())).toBeNull();
	});
});

describe('a name', () => {
	it('is its owner’s to change, but for an editor’s that has been checked', async () => {
		for (const id of [CARA, REV, EVE, OWNER]) {
			expect(await nameLocked(db, id)).toBe(false);
			expect(await setUserName(db, id, NEW)).toBe(true);
			expect((await person(id)).name).toEqual(NEW);
		}
		expect(await nameLocked(db, ED)).toBe(true);
		expect(await setUserName(db, ED, NEW)).toBe(false);
		expect((await person(ED)).name).toEqual(OLD);
	});

	it('is still to be given by an editor marked checked before they had one', async () => {
		await db.prepare('UPDATE users SET name = NULL WHERE id = ?').bind(ED).run();
		expect(await nameLocked(db, ED)).toBe(false);
		expect(await setUserName(db, ED, NEW)).toBe(true);
		expect(await person(ED)).toEqual({ name: NEW, verified: null });
	});

	it('loses its check when it becomes another, and keeps it when it does not', async () => {
		await check(REV);
		await setUserName(db, REV, OLD);
		expect((await person(REV)).verified).not.toBeNull();
		await setUserName(db, REV, NEW);
		expect((await person(REV)).verified).toBeNull();
	});
});

describe('asking for another name', () => {
	it('keeps it with its proof, and the name as it was', async () => {
		expect(await askForName(db, files, ED, NEW, proof(JPEG), at(NOW))).toEqual({ ok: true });
		const request = await nameRequestOf(db, ED);
		expect(request).toMatchObject({
			subject: ED,
			name: NEW,
			type: 'image/jpeg',
			createdAt: NOW,
			closedAt: null,
			reason: null
		});
		expect(await openNameRequests(db)).toEqual([request]);
		expect(await kept()).toEqual([proofKey(request!.id)]);
		expect((await person(ED)).name).toEqual(OLD);
	});

	it('takes another name, a file, of a kind that can be looked at, and not too large a one', async () => {
		const ask = async (name: FullName, file: unknown) => {
			const r = await askForName(db, files, ED, name, file);
			return r.ok || r.code;
		};
		expect(await ask(OLD, proof())).toBe('same');
		for (const none of [null, 'proof.pdf', new File([], 'empty.pdf'), proof('<html>')])
			expect(await ask(NEW, none)).toBe('proof');
		expect(await ask(NEW, proof(PDF, PROOF_MAX_BYTES + 1))).toBe('too-large');
		expect(await count(db, 'name_requests')).toBe(0);
		expect(await kept()).toEqual([]);
	});

	it('is one at a time, and only for whom the name is locked', async () => {
		const id = await asked();
		expect(await askForName(db, files, ED, named('sarangerel'), proof())).toEqual({
			ok: false,
			code: 'open'
		});
		expect(await askForName(db, files, EVE, NEW, proof())).toEqual({ ok: false, code: 'open' });
		expect(await nameRequestOf(db, ED)).toMatchObject({ id, name: NEW });
		expect(await kept()).toEqual([proofKey(id)]);
	});

	it('leaves no file behind when the request cannot be written', async () => {
		const broken = {
			prepare: (sql: string) => {
				if (sql.startsWith('INSERT')) throw new Error('D1 is away');
				return db.prepare(sql);
			}
		} as unknown as D1Database;
		await expect(askForName(broken, files, ED, NEW, proof())).rejects.toThrow('D1 is away');
		expect(await kept()).toEqual([]);
	});

	it('is not kept for an account deleted while its file was on the way', async () => {
		const slow = {
			put: async (key: string, value: Uint8Array) => {
				await db.prepare('UPDATE users SET email = NULL WHERE id = ?').bind(ED).run();
				return files.put(key, value);
			},
			delete: (key: string) => files.delete(key)
		} as unknown as R2Bucket;
		expect((await askForName(db, slow, ED, NEW, proof())).ok).toBe(false);
		expect(await count(db, 'name_requests')).toBe(0);
		expect(await kept()).toEqual([]);
	});

	it('can be taken back while it waits', async () => {
		await asked();
		expect(await withdrawName(db, files, ED)).toBe(true);
		expect(await nameRequestOf(db, ED)).toBeNull();
		expect(await kept()).toEqual([]);
		expect(await withdrawName(db, files, ED)).toBe(false);
	});
});

describe('deciding on it', () => {
	it('gives the name, checked anew, and drops the file', async () => {
		const id = await asked();
		await acceptName(db, files, as(EVE), ED, id, at(NOW));
		expect(await person(ED)).toEqual({ name: NEW, verified: { by: EVE, at: NOW } });
		expect(await nameRequestOf(db, ED)).toBeNull();
		expect(await kept()).toEqual([]);
		// Checked still: the next change takes proof too.
		expect(await nameLocked(db, ED)).toBe(true);
	});

	it('declines with a reason, and they may send another', async () => {
		const id = await asked();
		expect((await fails(declineName(db, files, as(EVE), ED, id, { reason: ' ' }))).code).toBe(
			'invalid'
		);
		await declineName(db, files, as(OWNER), ED, id, { reason: 'too dark to read' }, at(NOW));
		expect(await nameRequestOf(db, ED)).toMatchObject({
			closedAt: NOW,
			reason: 'too dark to read'
		});
		expect((await person(ED)).name).toEqual(OLD);
		expect(await openNameRequests(db)).toEqual([]);
		expect(await kept()).toEqual([]);
		expect(await withdrawName(db, files, ED)).toBe(false);

		const next = await asked(named('sarangerel'));
		expect(next).not.toBe(id);
		expect(await nameRequestOf(db, ED)).toMatchObject({ closedAt: null, reason: null });
	});

	it('is another editor’s, with a passkey just confirmed', async () => {
		const id = await asked();
		for (const who of [as(ED), as(REV), as(CARA), as(EVE, { passkeyFresh: false }), null]) {
			expect((await fails(acceptName(db, files, who, ED, id))).code).toBe('forbidden');
			expect((await fails(declineName(db, files, who, ED, id, { reason: 'r' }))).code).toBe(
				'forbidden'
			);
		}
		expect(await kept()).toEqual([proofKey(id)]);
	});

	it('is of the request that was looked at, once', async () => {
		const seen = await asked();
		await withdrawName(db, files, ED);
		const other = await asked(named('sarangerel'));
		for (const [subject, id] of [
			[ED, seen],
			[ED, ''],
			[REV, other]
		] as const) {
			expect((await fails(acceptName(db, files, as(EVE), subject, id))).code).toBe('state');
			expect(
				(await fails(declineName(db, files, as(EVE), subject, id, { reason: 'r' }))).code
			).toBe('state');
		}
		expect((await person(ED)).name).toEqual(OLD);
		expect((await person(REV)).verified).toBeNull();

		const both = await Promise.allSettled([
			acceptName(db, files, as(EVE), ED, other),
			acceptName(db, files, as(OWNER), ED, other)
		]);
		expect(both.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
		expect((await person(ED)).name).toEqual(named('sarangerel'));
	});

	it('stands even when the file cannot be deleted then: the night does it', async () => {
		const id = await asked();
		const stuck = { delete: () => Promise.reject(new Error('R2 is away')) } as unknown as R2Bucket;
		const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		await acceptName(db, stuck, as(EVE), ED, id);
		expect(log).toHaveBeenCalledOnce();
		log.mockRestore();
		expect((await person(ED)).name).toEqual(NEW);
		expect(await kept()).toEqual([proofKey(id)]);
		expect(await cleanNameRequests(db, files, new Date(Date.now() + DAY))).toBe(1);
		expect(await kept()).toEqual([]);
	});
});

describe('the nightly cleanup', () => {
	it('gives a request up before the thirtieth day, then forgets that too', async () => {
		const id = await asked();
		await cleanNameRequests(db, files, daysOn(28.9));
		expect(await nameRequestOf(db, ED)).toMatchObject({ id, closedAt: null });
		expect(await kept()).toEqual([proofKey(id)]);

		await cleanNameRequests(db, files, daysOn(29));
		expect(await nameRequestOf(db, ED)).toMatchObject({
			id,
			closedAt: daysOn(29).toISOString(),
			reason: null
		});
		expect(await kept()).toEqual([]);
		expect((await person(ED)).name).toEqual(OLD);

		await cleanNameRequests(db, files, daysOn(57.9));
		expect(await nameRequestOf(db, ED)).not.toBeNull();
		await cleanNameRequests(db, files, daysOn(58));
		expect(await nameRequestOf(db, ED)).toBeNull();
	});

	it('leaves alone a file just written, and every other file of the bucket', async () => {
		await files.put('export/head.json', '{}');
		await files.put(proofKey('new'), 'x');
		expect((await cleanup({ DB: db, FILES: files }, new Date())).proofs).toBe(0);
		expect(await kept()).toEqual(['export/head.json', proofKey('new')]);
		expect((await cleanup({ DB: db, FILES: files }, new Date(Date.now() + DAY))).proofs).toBe(1);
		expect(await kept()).toEqual(['export/head.json']);
	});
});
