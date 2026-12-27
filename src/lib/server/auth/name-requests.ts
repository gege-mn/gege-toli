import type { SessionUser } from '../../session.ts';
import { all, batch, first, prepare, run } from '../db.ts';
import {
	acting,
	allow,
	EditorialError,
	LIMITS,
	nowOf,
	required,
	type Options
} from '../editorial/common.ts';
import { deleteAll, listAll } from '../export/r2.ts';
import { can } from '../policy.ts';
import { randomToken } from './crypto.ts';
import type { FullName } from './names.ts';
import { NAME_LOCKED } from './store.ts';

// An editor's checked name changes only with proof: the new one waits with a photo or a PDF of a
// document that shows it until another editor accepts or declines it. The file is in R2 under
// `proofs/`, which nothing public serves, and goes as soon as it is decided.

const PROOFS = 'proofs/';
export const proofKey = (id: string) => PROOFS + id;

export const PROOF_MAX_BYTES = 10 * 1024 * 1024;

const HOUR = 60 * 60 * 1000;
/**
 * How long a request waits, and then how long the answer to it is kept. The cleanup runs once a
 * night, so this is what deletes a file before the thirty days that the privacy text promises.
 */
export const NAME_REQUEST_DAYS = 29;

export type ProofType = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

const STARTS: readonly [ProofType, ...marks: [at: number, text: string][]][] = [
	['image/jpeg', [0, '\xff\xd8\xff']],
	['image/png', [0, '\x89PNG\r\n\x1a\n']],
	['image/webp', [0, 'RIFF'], [8, 'WEBP']],
	['application/pdf', [0, '%PDF-']]
];

/** What a file is by its first bytes, whatever its name or its sender says. */
export function proofType(bytes: Uint8Array): ProofType | null {
	const head = String.fromCharCode(...bytes.subarray(0, 12));
	const found = STARTS.find(([, ...marks]) =>
		marks.every(([at, text]) => head.startsWith(text, at))
	);
	return found?.[0] ?? null;
}

export interface NameRequest {
	id: string;
	subject: number;
	name: FullName;
	type: ProofType;
	createdAt: string;
	/** When it was declined, or given up after `NAME_REQUEST_DAYS`: then without a reason. */
	closedAt: string | null;
	reason: string | null;
}

interface Row {
	id: string;
	user_id: number;
	name: string;
	type: ProofType;
	created_at: string;
	closed_at: string | null;
	reason: string | null;
}

const REQUEST =
	'SELECT id, user_id, name, type, created_at, closed_at, reason FROM name_requests WHERE';

const toRequest = (r: Row): NameRequest => ({
	id: r.id,
	subject: r.user_id,
	name: JSON.parse(r.name) as FullName,
	type: r.type,
	createdAt: r.created_at,
	closedAt: r.closed_at,
	reason: r.reason
});

/** The person's request, waiting or answered, if there is one. */
export async function nameRequestOf(db: D1Database, userId: number): Promise<NameRequest | null> {
	const row = await first<Row>(db, `${REQUEST} user_id = ?`, userId);
	return row ? toRequest(row) : null;
}

/** Those that wait to be decided, the oldest first. */
export const openNameRequests = async (db: D1Database): Promise<NameRequest[]> =>
	(await all<Row>(db, `${REQUEST} closed_at IS NULL ORDER BY created_at`)).map(toRequest);

/** Whether the person's name changes only with proof. */
export const nameLocked = async (db: D1Database, userId: number) =>
	(await first(db, `SELECT 1 FROM users WHERE id = ? AND ${NAME_LOCKED}`, userId)) !== null;

/** Deletes a request's file. Should that fail, the nightly cleanup does it. */
export async function dropProof(files: R2Bucket, id: string) {
	try {
		await files.delete(proofKey(id));
	} catch (e) {
		console.error('a proof was left for the cleanup:', e);
	}
}

export type AskResult = { ok: true } | { ok: false; code: 'same' | 'proof' | 'too-large' | 'open' };

/** Files a new name with its proof, in the place of an answered request. */
export async function askForName(
	db: D1Database,
	files: R2Bucket,
	userId: number,
	name: FullName,
	proof: unknown,
	options: Options = {}
): Promise<AskResult> {
	const value = JSON.stringify(name);
	const now = await first<{ name: string }>(db, 'SELECT name FROM users WHERE id = ?', userId);
	if (now?.name === value) return { ok: false, code: 'same' };
	if (!(proof instanceof Blob) || proof.size === 0) return { ok: false, code: 'proof' };
	if (proof.size > PROOF_MAX_BYTES) return { ok: false, code: 'too-large' };
	const bytes = new Uint8Array(await proof.arrayBuffer());
	const type = proofType(bytes);
	if (!type) return { ok: false, code: 'proof' };

	const id = randomToken();
	await files.put(proofKey(id), bytes, { httpMetadata: { contentType: type } });
	let filed = false;
	try {
		const { meta } = await run(
			db,
			`INSERT INTO name_requests (id, user_id, name, type, created_at)
			SELECT ?, id, ?, ?, ? FROM users WHERE id = ? AND ${NAME_LOCKED}
			ON CONFLICT (user_id) DO UPDATE SET id = excluded.id, name = excluded.name,
				type = excluded.type, created_at = excluded.created_at,
				closed_at = NULL, closed_by = NULL, reason = NULL
			WHERE closed_at IS NOT NULL`,
			id,
			value,
			type,
			nowOf(options),
			userId
		);
		filed = meta.changes > 0;
	} finally {
		if (!filed) await dropProof(files, id);
	}
	return filed ? { ok: true } : { ok: false, code: 'open' };
}

/** Takes one's own request back while it waits. */
export async function withdrawName(db: D1Database, files: R2Bucket, userId: number) {
	const gone = await first<{ id: string }>(
		db,
		'DELETE FROM name_requests WHERE user_id = ? AND closed_at IS NULL RETURNING id',
		userId
	);
	if (gone) await dropProof(files, gone.id);
	return gone !== null;
}

async function decider(db: D1Database, user: SessionUser | null, subject: number) {
	const me = await acting(db, user);
	allow(can(me, 'decide') && me.id !== subject, `decide on the name of contributor ${subject}`);
	return me;
}

const closed = () => new EditorialError('state', ['that request is closed']);

/** Gives the person the name they asked for, checked now by this editor. */
export async function acceptName(
	db: D1Database,
	files: R2Bucket,
	user: SessionUser | null,
	subject: number,
	id: string,
	options: Options = {}
): Promise<void> {
	const me = await decider(db, user, subject);
	const waits = 'id = ? AND user_id = ? AND closed_at IS NULL';
	const [changed] = await batch(db, [
		prepare(
			db,
			`UPDATE users SET verified = ?, name = (SELECT name FROM name_requests WHERE ${waits})
			WHERE id = ? AND EXISTS (SELECT 1 FROM name_requests WHERE ${waits})`,
			[JSON.stringify({ by: me.id, at: nowOf(options) }), id, subject, subject, id, subject]
		),
		prepare(db, `DELETE FROM name_requests WHERE ${waits}`, [id, subject])
	]);
	if (changed.meta.changes === 0) throw closed();
	await dropProof(files, id);
}

/** Declines the name, with a reason the person reads; they can send another. */
export async function declineName(
	db: D1Database,
	files: R2Bucket,
	user: SessionUser | null,
	subject: number,
	id: string,
	input: { reason: string },
	options: Options = {}
): Promise<void> {
	const reason = required(input.reason, LIMITS.words, 'reason');
	const me = await decider(db, user, subject);
	const { meta } = await run(
		db,
		`UPDATE name_requests SET closed_at = ?, closed_by = ?, reason = ?
		WHERE id = ? AND user_id = ? AND closed_at IS NULL`,
		nowOf(options),
		me.id,
		reason,
		id,
		subject
	);
	if (meta.changes === 0) throw closed();
	await dropProof(files, id);
}

/**
 * The nightly part: gives up a request nobody decided in `NAME_REQUEST_DAYS`, drops an answer as
 * old, and deletes every file no request waits with.
 */
export async function cleanNameRequests(db: D1Database, files: R2Bucket, now: Date) {
	const cutoff = new Date(now.getTime() - NAME_REQUEST_DAYS * 24 * HOUR).toISOString();
	await batch(db, [
		prepare(db, 'DELETE FROM name_requests WHERE closed_at <= ?', [cutoff]),
		prepare(
			db,
			'UPDATE name_requests SET closed_at = ? WHERE closed_at IS NULL AND created_at <= ?',
			[now.toISOString(), cutoff]
		)
	]);
	const kept = new Set((await openNameRequests(db)).map((r) => proofKey(r.id)));
	// A file is written just before its request is.
	const settled = now.getTime() - HOUR;
	const left = [...(await listAll(files, PROOFS)).values()]
		.filter((file) => !kept.has(file.key) && file.uploaded.getTime() < settled)
		.map((file) => file.key);
	await deleteAll(files, left);
	return left.length;
}
