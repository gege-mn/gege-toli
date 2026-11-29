import { createHash, randomBytes } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { eventHash } from '../events/hash.ts';

// What the browser tests need in the local database beside the dictionary
// itself: people of each kind, signed in, and a suggestion in every state, with
// votes, comments and events. A fresh `pnpm run db:reset` has none of them.

// Long and short words of the dictionary: халдваргүйжүүлэгч, the longest;
// найзуудтайгаа, the longest reviewed; наймдахь, with eleven misspellings;
// ийм, its rejected spelling, and аа, with five Cyrillic spellings.
export const LONGEST = 19255;
export const LONG = 10670;

const PEOPLE = {
	editor: { email: 'ink-editor@example.test', role: 'editor', named: true, fresh: true },
	keyless: { email: 'ink-keyless@example.test', role: 'editor', named: true, fresh: false },
	contributor: {
		email: 'ink-contributor@example.test',
		role: 'contributor',
		named: true,
		fresh: false
	},
	newcomer: { email: 'ink-newcomer@example.test', role: 'contributor', named: false, fresh: false }
} as const;
export type Who = keyof typeof PEOPLE;

export type Seeded = {
	ids: Record<Who, number>;
	tokens: Record<Who, string>;
	/** The suggestions, by what they are. */
	suggestions: Record<string, number>;
	/** The last event that is about one of them. */
	event: number;
	/** The import of the longest word. */
	imported: number;
	/** The page of the first person's reviewed entries that holds the longest one. */
	reviewed: number;
};
function database() {
	const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
	const file = readdirSync(dir).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
	if (!file) throw new Error('no local database: run pnpm run db:reset');
	const db = new DatabaseSync(join(dir, file));
	// The test files seed side by side while the server holds the file open.
	db.exec('PRAGMA busy_timeout = 20000');
	return db;
}

const NAME = JSON.stringify({
	bichig: { given: 'ᠲᠡᠰᠲ', father: 'ᠭᠠᠩᠪᠠᠭᠠᠲᠤᠷ' },
	cyrillic: { given: 'Мөнхжаргалсайхан', father: 'Ганбаатар' },
	latin: { given: 'Munkhjargalsaikhan', father: 'Ganbaatar' }
});

const COMMENT =
	'Ингэж бичдэг гэдгийг толь бичгээс шалгасан: халдваргүйжүүлэлтийнхэнтэйгээ адил урт үг ч ингэж бичигддэг.';

/** Adds them once, with new sessions each time; safe from several test files at once. */
export async function seed(): Promise<Seeded> {
	const db = database();
	db.exec('BEGIN IMMEDIATE');
	try {
		const now = new Date().toISOString();
		const later = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
		const ids = {} as Record<Who, number>;
		const tokens = {} as Record<Who, string>;
		for (const [who, p] of Object.entries(PEOPLE) as [Who, (typeof PEOPLE)[Who]][]) {
			db.prepare(
				`INSERT INTO users (email, role, name, display, terms_at, created_at)
				 VALUES (?, ?, ?, 'named', ?, ?)
				 ON CONFLICT (email) DO UPDATE SET role = excluded.role, name = excluded.name,
				   terms_at = excluded.terms_at, blocked_at = NULL`
			).run(p.email, p.role, p.named ? NAME : null, p.named ? now : null, now);
			const row = db.prepare('SELECT id FROM users WHERE email = ?').get(p.email);
			ids[who] = (row as { id: number }).id;
			tokens[who] = randomBytes(32).toString('base64url');
			db.prepare(
				`INSERT INTO sessions (id, user_id, created_at, expires_at, seen_at, passkey_at)
				 VALUES (?, ?, ?, ?, ?, ?)`
			).run(
				createHash('sha256').update(tokens[who]).digest('hex'),
				ids[who],
				now,
				later,
				now,
				p.fresh ? now : null
			);
		}

		const wordRow = (id: number) => {
			const row = db.prepare('SELECT doc, version, last_event FROM words WHERE id = ?').get(id) as {
				doc: string;
				version: number;
				last_event: number;
			};
			const proposal = JSON.parse(row.doc) as Record<string, unknown> & { cyrillic: string[] };
			for (const key of ['id', 'status', 'review']) delete proposal[key];
			return { ...row, proposal };
		};
		const others = (p: { cyrillic: string[] }, ...more: string[]) => ({
			...p,
			cyrillic: [...p.cyrillic, ...more]
		});
		const wanted: [string, string, number | null, unknown, string][] = [
			['short', 'edit', 3230, others(wordRow(3230).proposal, 'иймэрхүү'), 'open'],
			['several', 'edit', 850, wordRow(850).proposal, 'open'],
			['edit', 'edit', LONG, others(wordRow(LONG).proposal, 'найзуудтайгаан'), 'open'],
			['open', 'new', null, wordRow(19257).proposal, 'open'],
			['ordinal', 'edit', 10595, others(wordRow(10595).proposal, 'найман залаа'), 'open'],
			['proposed', 'edit', LONGEST, others(wordRow(LONGEST).proposal, 'халдваргүй'), 'proposed'],
			['pending', 'edit', 29405, others(wordRow(29405).proposal, 'мэргэжилтнүүдээ'), 'pending'],
			[
				'split',
				'split',
				850,
				{
					keep: { ...wordRow(850).proposal, cyrillic: wordRow(850).proposal.cyrillic.slice(0, 1) },
					into: { ...wordRow(850).proposal, cyrillic: wordRow(850).proposal.cyrillic.slice(1) }
				},
				'open'
			],
			['rejected', 'edit', LONGEST, others(wordRow(LONGEST).proposal, 'халдваргүй'), 'rejected'],
			['withdrawn', 'new', null, wordRow(8130).proposal, 'withdrawn'],
			['accepted', 'edit', 4878, wordRow(4878).proposal, 'accepted']
		];
		const mine = () =>
			db
				.prepare('SELECT id, comment FROM suggestions WHERE actor = ? ORDER BY id')
				.all(ids.contributor) as { id: number; comment: string }[];
		if (mine().length === 0) {
			const head = db.prepare('SELECT id, hash, at FROM events ORDER BY id DESC LIMIT 1').get() as {
				id: number;
				hash: string;
				at: string;
			};
			const append = async (e: {
				type: string;
				actor: number;
				word?: number | null;
				suggestion?: number;
				subject?: number;
				data: unknown;
				reason?: string;
			}) => {
				const row = {
					prev_hash: head.hash,
					id: head.id + 1,
					at: head.at > now ? head.at : now,
					actor: e.actor,
					type: e.type,
					word_id: e.word ?? null,
					suggestion_id: e.suggestion ?? null,
					subject: e.subject ?? null,
					data: JSON.stringify(e.data),
					reason: e.reason ?? null
				};
				const hash = await eventHash(row);
				db.prepare(
					`INSERT INTO events (id, at, actor, type, word_id, suggestion_id, subject, data, reason, prev_hash, hash)
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
				).run(
					row.id,
					row.at,
					row.actor,
					row.type,
					row.word_id,
					row.suggestion_id,
					row.subject,
					row.data,
					row.reason,
					row.prev_hash,
					hash
				);
				Object.assign(head, { id: row.id, hash, at: row.at });
			};
			for (const [key, kind, word, proposal, state] of wanted) {
				const decided = state !== 'open' && state !== 'proposed' && state !== 'withdrawn';
				const { lastInsertRowid } = db
					.prepare(
						`INSERT INTO suggestions (word_id, kind, actor, base_version, proposal, evidence, comment,
						   state, reason_code, decided_by, decided_at, decision, accept_status, created_at, updated_at)
						 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
					)
					.run(
						word,
						kind,
						ids.contributor,
						word === null ? null : wordRow(word).version,
						JSON.stringify(proposal),
						COMMENT,
						key,
						state,
						state === 'rejected' ? 'contradicts-ruling' : null,
						decided ? ids.editor : null,
						decided ? now : null,
						decided ? COMMENT : null,
						state === 'pending' || state === 'accepted' ? 'ruled' : null,
						now,
						now
					);
				const id = Number(lastInsertRowid);
				await append({
					type: 'suggestion.open',
					actor: ids.contributor,
					word,
					suggestion: id,
					data: { kind, proposal, ...(word === null ? {} : { version: wordRow(word).version }) }
				});
				if (state === 'rejected') {
					await append({
						type: 'suggestion.reject',
						actor: ids.editor,
						word,
						suggestion: id,
						data: { code: 'contradicts-ruling' },
						reason: COMMENT
					});
				}
				for (const voter of ['editor', 'keyless'] as const) {
					db.prepare(
						'INSERT INTO votes (suggestion_id, actor, value, created_at) VALUES (?, ?, ?, ?)'
					).run(id, ids[voter], voter === 'editor' ? 1 : -1, now);
				}
				db.prepare(
					'INSERT INTO comments (suggestion_id, actor, body, created_at) VALUES (?, ?, ?, ?)'
				).run(id, ids.editor, COMMENT, now);
			}
			await append({
				type: 'role.change',
				actor: 1,
				subject: ids.contributor,
				data: { from: 'reviewer', to: 'contributor' }
			});
		}
		const suggestions = Object.fromEntries(mine().map((s) => [s.comment, s.id]));
		const event = db
			.prepare("SELECT MAX(id) AS id FROM events WHERE type = 'suggestion.reject'")
			.get() as { id: number };
		const before = db
			.prepare(
				`SELECT COUNT(*) AS n FROM words AS w, words AS long
				 WHERE long.id = ? AND json_extract(w.doc, '$.review.by') = 1
				 AND (json_extract(w.doc, '$.review.date'), w.id) >
				     (json_extract(long.doc, '$.review.date'), long.id)`
			)
			.get(LONG) as { n: number };
		db.exec('COMMIT');
		return {
			ids,
			tokens,
			suggestions,
			event: event.id,
			imported: wordRow(LONGEST).last_event,
			reviewed: Math.floor(before.n / 24) + 1
		};
	} catch (e) {
		db.exec('ROLLBACK');
		throw e;
	} finally {
		db.close();
	}
}
