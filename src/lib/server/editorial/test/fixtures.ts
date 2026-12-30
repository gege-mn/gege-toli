import { toScript } from '@gege-mn/mongol-bichig';
import type { Role, SessionUser } from '../../../session.ts';
import type { Word } from '../../../words.ts';
import { changeEntry, type WordInput } from '../../entries.ts';
import { kindOf } from '../../../editorial/form.ts';
import { verifyChain } from '../../events.ts';
import { EditorialError } from '../common.ts';
import type { Proposal } from '../proposal.ts';

/** The people every editorial test starts with. */
export const OWNER = 1;
export const ED = 2;
export const EVE = 3;
export const REV = 4;
export const CARA = 5;
export const CARL = 6;
/** Signed up, but no name and no terms yet. */
export const NEW = 7;

const ROLES: Record<number, Role> = {
	[OWNER]: 'owner',
	[ED]: 'editor',
	[EVE]: 'editor',
	[REV]: 'reviewer',
	[CARA]: 'contributor',
	[CARL]: 'contributor',
	[NEW]: 'contributor'
};

/** When the fixture's people joined. */
const JOINED = '2026-11-01T00:00:00.000Z';

export const at = (iso: string) => ({ now: () => iso });

const TABLES = [
	'events',
	'words',
	'reviews',
	'search_keys',
	'search_text',
	'users',
	'suggestions',
	'votes',
	'comments',
	'role_requests',
	'blocks',
	'name_requests',
	'limits',
	'definitions',
	'definition_versions'
];

export async function reset(db: D1Database) {
	await db.batch(TABLES.map((t) => db.prepare(`DELETE FROM ${t}`)));
	const name = JSON.stringify({ bichig: { given: toScript('bayar'), father: toScript('dorji') } });
	await db.batch(
		Object.entries(ROLES).map(([id, role]) =>
			db
				.prepare(
					'INSERT INTO users (id, email, role, name, terms_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'
				)
				.bind(
					Number(id),
					`person${id}@example.test`,
					role,
					Number(id) === NEW ? null : name,
					Number(id) === NEW ? null : JOINED,
					JOINED
				)
		)
	);
}

/** The session of person `id`, with their fixture role unless given, ready and passkey-fresh. */
export const as = (id: number, over: Partial<SessionUser> = {}): SessionUser => ({
	id,
	role: ROLES[id] ?? 'contributor',
	name: null,
	display: 'named',
	ready: id !== NEW,
	passkeyFresh: true,
	...over
});

export const proposal = (roman: string, over: Partial<Proposal> = {}): Proposal => ({
	lang: 'mn',
	bichig: toScript(roman),
	roman,
	cyrillic: ['уул'],
	kind: kindOf('word', over.cyrillic ?? [], over.names?.[0]),
	...over
});

export const word = (roman: string, over: Partial<Word> = {}): WordInput => ({
	...proposal(roman),
	kind: kindOf('word', over.cyrillic ?? [], over.names?.[0]),
	status: 'unchecked',
	...over
});

export const review = (by = OWNER, date = '2026-11-28') =>
	({ by, date, basis: 'reviewed' }) as const;

/**
 * An entry made by the owner, outside any suggestion, when the fixture's people joined unless
 * told otherwise. Never at the wall clock's time: event times never go back, so a seed made now
 * would carry every later change a test dates before now forward to now.
 */
export const seed = async (db: D1Database, doc: WordInput, when = at(JOINED)) =>
	(await changeEntry(db, { type: 'word.create', actor: OWNER, doc }, when)).id;

/** The EditorialError a promise rejects with. */
export async function fails(p: Promise<unknown>): Promise<{ code: string; problems: string[] }> {
	try {
		await p;
	} catch (e) {
		if (e instanceof EditorialError) return { code: e.code, problems: e.problems };
		throw e;
	}
	throw new Error('it did not fail');
}

/** Uses up person `id`'s hourly allowance of `action` for the hour of `iso`. */
export const exhaust = (db: D1Database, action: string, id: number, iso: string, max: number) =>
	db
		.prepare('INSERT INTO limits (key, count, expires_at) VALUES (?, ?, ?)')
		.bind(`${action}:${id}:${iso.slice(0, 13)}`, max, '2100-01-01T00:00:00.000Z')
		.run();

export async function chainOk(db: D1Database) {
	const v = await verifyChain(db);
	if (!v.ok) throw new Error(`the chain breaks at event ${v.id}: ${v.problem}`);
	return v.checked;
}

export const count = async (db: D1Database, table: string) =>
	(await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;
