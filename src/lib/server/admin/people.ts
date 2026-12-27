import type { Contributor } from '../../contributors.ts';
import { ROLES, type Role } from '../../session.ts';
import {
	nameRequestOf,
	openNameRequests,
	type NameRequest,
	type ProofType
} from '../auth/name-requests.ts';
import { nameValues, type NameValues } from '../auth/names.ts';
import { all, first, page, type Page, type Value } from '../db.ts';
import { eligibility, type ContributorStats, type Eligibility } from '../policy.ts';
import {
	blockHistory,
	contributorStats,
	openRequests,
	profileStats,
	promotionCandidates,
	type Candidate,
	type ProfileStats,
	type RoleRequest
} from '../editorial/index.ts';

// What the admin pages read about people. Editors see a person's name even
// when it is shown by number elsewhere, and the private block reason; never
// the address.

export type Name = Contributor['name'] | null;

export interface PersonRow {
	id: number;
	role: Role;
	name: Name;
	display: 'named' | 'numbered';
	createdAt: string;
	blockedAt: string | null;
	/** Private: editors only. */
	blockedReason: string | null;
	/** Deleted accounts keep their number and name, and have no address. */
	deleted: boolean;
	verified: { by: number | null; at: string | null } | null;
}

interface UserRow extends Record<string, unknown> {
	id: number;
	role: string;
	name: string | null;
	display: string;
	created_at: string;
	blocked_at: string | null;
	blocked_reason: string | null;
	has_email: number;
	verified: string | null;
}

const USER = `SELECT id, role, name, display, created_at, blocked_at, blocked_reason,
	email IS NOT NULL AS has_email, verified FROM users`;

const parseJson = <T>(text: string | null): T | null => {
	if (!text) return null;
	try {
		return JSON.parse(text) as T;
	} catch {
		return null;
	}
};

const toPerson = (r: UserRow): PersonRow => {
	const v = parseJson<{ by?: unknown; at?: unknown }>(r.verified);
	return {
		id: r.id,
		role: (ROLES as readonly string[]).includes(r.role) ? (r.role as Role) : 'contributor',
		name: parseJson<NonNullable<Name>>(r.name),
		display: r.display === 'numbered' ? 'numbered' : 'named',
		createdAt: r.created_at,
		blockedAt: r.blocked_at,
		blockedReason: r.blocked_reason,
		deleted: !r.has_email,
		verified:
			r.verified === null
				? null
				: {
						by: typeof v?.by === 'number' ? v.by : null,
						at: typeof v?.at === 'string' ? v.at : null
					}
	};
};

export interface PeopleQuery {
	/** A contributor number (`12`, `№ 12`, `#12`) or part of a name in any script. */
	q?: string;
	role?: Role;
	blocked?: boolean;
}

const PEOPLE_PAGE = 50;

/** A number typed as one: digits, perhaps after № or #. */
export const asNumber = (q: string): number | null => {
	const m = /^\s*(?:№|#|n[o°]\.?)?\s*(\d{1,9})\s*$/iu.exec(q);
	return m ? Number(m[1]) : null;
};

// SQLite folds case for ASCII only; a Cyrillic or Latin name part is written
// with a capital, so the query is tried as typed, in lower case and capitalized.
const casings = (q: string) => {
	const lower = q.toLocaleLowerCase('mn');
	const capital = lower.charAt(0).toLocaleUpperCase('mn') + lower.slice(1);
	return [...new Set([q, lower, capital])];
};

const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => '\\' + c)}%`;

/** People for /admin/people, newest first. */
export async function searchPeople(
	db: D1Database,
	query: PeopleQuery,
	options: { before?: number | null; limit?: number } = {}
): Promise<Page<PersonRow>> {
	const where: string[] = [];
	const params: Value[] = [];
	const q = (query.q ?? '').trim().slice(0, 64);
	if (q !== '') {
		const n = asNumber(q);
		if (n !== null) {
			where.push('id = ?');
			params.push(n);
		} else {
			const forms = casings(q);
			where.push(`(${forms.map(() => "name LIKE ? ESCAPE '\\'").join(' OR ')})`);
			params.push(...forms.map(like));
		}
	}
	if (query.role) {
		where.push('role = ?');
		params.push(query.role);
	}
	if (query.blocked !== undefined) {
		where.push(query.blocked ? 'blocked_at IS NOT NULL' : 'blocked_at IS NULL');
	}
	const p = await page<UserRow>(
		db,
		`${USER} WHERE ${[...where, '{where}'].join(' AND ')}`,
		params,
		{
			before: options.before,
			limit: options.limit ?? PEOPLE_PAGE
		}
	);
	return { items: p.items.map(toPerson), next: p.next };
}

export async function getPerson(db: D1Database, id: number): Promise<PersonRow | null> {
	const row = await first<UserRow>(db, `${USER} WHERE id = ?`, id);
	return row ? toPerson(row) : null;
}

/** The names of these people, for showing who did what. */
export async function namesOf(
	db: D1Database,
	ids: Iterable<number | null | undefined>
): Promise<Record<number, Name>> {
	const wanted = [...new Set([...ids].filter((id): id is number => Number.isInteger(id)))];
	const out: Record<number, Name> = {};
	for (const id of wanted) out[id] = null;
	for (let i = 0; i < wanted.length; i += 100) {
		const chunk = wanted.slice(i, i + 100);
		const rows = await all<{ id: number; name: string | null }>(
			db,
			`SELECT id, name FROM users WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const r of rows) out[r.id] = parseJson<NonNullable<Name>>(r.name);
	}
	return out;
}

export interface RoleChange {
	event: number;
	at: string;
	actor: number;
	subject: number;
	from: Role;
	to: Role;
	/** The editor who asked, when a second carried it out. */
	first: number | null;
	reason: string | null;
}

interface ChangeRow extends Record<string, unknown> {
	id: number;
	at: string;
	actor: number;
	subject: number;
	data: string;
	reason: string | null;
}

const toChange = (r: ChangeRow): RoleChange => {
	const d = parseJson<{ from?: Role; to?: Role; first?: number }>(r.data) ?? {};
	return {
		event: r.id,
		at: r.at,
		actor: r.actor,
		subject: r.subject,
		from: d.from ?? 'contributor',
		to: d.to ?? 'contributor',
		first: d.first ?? null,
		reason: r.reason
	};
};

const CHANGES = `SELECT id, at, actor, subject, data, reason FROM events WHERE type = 'role.change'`;

/** A person's role changes, newest first. */
const roleHistory = async (db: D1Database, subject: number) =>
	(await all<ChangeRow>(db, `${CHANGES} AND subject = ? ORDER BY id DESC LIMIT 100`, subject)).map(
		toChange
	);

const recentRoleChanges = async (db: D1Database, limit = 10) =>
	(await all<ChangeRow>(db, `${CHANGES} ORDER BY id DESC LIMIT ?`, limit)).map(toChange);

export interface PasskeyReset {
	id: number;
	actor: number;
	reason: string;
	removed: number;
	at: string;
}

const passkeyResets = (db: D1Database, subject: number) =>
	all<PasskeyReset>(
		db,
		'SELECT id, actor, reason, removed, at FROM passkey_resets WHERE subject = ? ORDER BY id DESC',
		subject
	);

export interface PersonDetail {
	person: PersonRow;
	passkeys: number;
	roles: RoleChange[];
	blocks: Awaited<ReturnType<typeof blockHistory>>;
	resets: PasskeyReset[];
	stats: ProfileStats;
	promotion: ContributorStats | null;
	eligibility: Eligibility;
	/** The open request about them, if any. */
	request: RoleRequest | null;
	/** The name they ask for with proof, if one waits. */
	nameRequest: { id: string; type: ProofType; createdAt: string; values: NameValues } | null;
	names: Record<number, Name>;
}

const shownRequest = ({ id, type, createdAt, name }: NameRequest) => ({
	id,
	type,
	createdAt,
	values: nameValues(name)
});

export async function personDetail(
	db: D1Database,
	id: number,
	now: Date
): Promise<PersonDetail | null> {
	const person = await getPerson(db, id);
	if (!person) return null;
	const [passkeys, roles, blocks, resets, stats, promotion, request, asked] = await Promise.all([
		first<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM passkeys WHERE user_id = ?', id),
		roleHistory(db, id),
		blockHistory(db, id),
		passkeyResets(db, id),
		profileStats(db, id),
		contributorStats(db, id),
		openRequests(db).then((list) => list.find((r) => r.subject === id) ?? null),
		nameRequestOf(db, id)
	]);
	const names = await namesOf(db, [
		...roles.flatMap((r) => [r.actor, r.first]),
		...blocks.flatMap((b) => [b.actor, b.first_by]),
		...resets.map((r) => r.actor),
		request?.firstBy,
		person.verified?.by
	]);
	return {
		person,
		passkeys: passkeys?.n ?? 0,
		roles,
		blocks,
		resets,
		stats,
		promotion,
		eligibility: promotion ? eligibility(promotion, now) : { next: null },
		request,
		nameRequest: asked?.closedAt === null ? shownRequest(asked) : null,
		names
	};
}

export type RoleCounts = Record<Role, number>;

export interface Overview {
	people: RoleCounts & { total: number; blocked: number };
	/** Requests another editor started, which this one may agree to or decline. */
	awaiting: RoleRequest[];
	/** The other editors who ask for another name, and when they did. */
	nameRequests: { subject: number; createdAt: string }[];
	/** This editor's own requests, waiting for someone else. */
	mine: RoleRequest[];
	recent: RoleChange[];
	candidates: Candidate[];
	names: Record<number, Name>;
}

const OVERVIEW_CANDIDATES = 20;

export async function overview(db: D1Database, viewer: number, now: Date): Promise<Overview> {
	const [counts, requests, recent, candidates, asked] = await Promise.all([
		all<{ role: string; n: number; blocked: number }>(
			db,
			'SELECT role, COUNT(*) AS n, SUM(blocked_at IS NOT NULL) AS blocked FROM users GROUP BY role'
		),
		openRequests(db),
		recentRoleChanges(db),
		promotionCandidates(db, now),
		openNameRequests(db)
	]);
	const people = { contributor: 0, reviewer: 0, editor: 0, owner: 0, total: 0, blocked: 0 };
	for (const c of counts) {
		if ((ROLES as readonly string[]).includes(c.role)) people[c.role as Role] = c.n;
		people.total += c.n;
		people.blocked += c.blocked ?? 0;
	}
	const shown = candidates.slice(0, OVERVIEW_CANDIDATES);
	const awaiting = requests.filter((r) => r.firstBy !== viewer);
	const mine = requests.filter((r) => r.firstBy === viewer);
	const nameRequests = asked
		.filter((r) => r.subject !== viewer)
		.map(({ subject, createdAt }) => ({ subject, createdAt }));
	const names = await namesOf(db, [
		...requests.flatMap((r) => [r.subject, r.firstBy]),
		...nameRequests.map((r) => r.subject),
		...recent.flatMap((r) => [r.subject, r.actor, r.first])
	]);
	for (const c of shown) names[c.id] = c.name;
	return { people, awaiting, nameRequests, mine, recent, candidates: shown, names };
}
