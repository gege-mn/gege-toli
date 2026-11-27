import {
	NAME_PARTS,
	SCRIPTS,
	formatContributor,
	type Contributor,
	type Name
} from '../../contributors.ts';

/** The columns of a `users` row the export may read. Nothing else is ever passed in. */
export interface UserRow {
	id: number;
	name: string | null;
	display: string;
}

function canonicalName(value: unknown): Contributor['name'] {
	const name = value as Record<string, Record<string, string> | undefined>;
	const out: Record<string, Name> = {};
	for (const script of SCRIPTS) {
		const parts = name[script];
		if (!parts) continue;
		const ordered: Record<string, string> = {};
		for (const part of NAME_PARTS) if (parts[part] !== undefined) ordered[part] = parts[part];
		out[script] = ordered as Name;
	}
	return out as Contributor['name'];
}

export function publicContributor(row: UserRow): Contributor {
	if (row.display !== 'named' || row.name === null) return { id: row.id };
	const name: unknown = JSON.parse(row.name);
	if (typeof name !== 'object' || name === null || !('bichig' in name)) return { id: row.id };
	return { id: row.id, name: canonicalName(name) };
}

/**
 * Users → the public contributors, numbers running from 1 with one each, so a number with no row
 * (a person removed) is listed by number alone.
 */
export function contributorList(rows: Iterable<UserRow>): Contributor[] {
	const byId = new Map<number, UserRow>();
	let max = 0;
	for (const row of rows) {
		byId.set(row.id, row);
		if (row.id > max) max = row.id;
	}
	const out: Contributor[] = [];
	for (let id = 1; id <= max; id++) {
		const row = byId.get(id);
		out.push(row ? publicContributor(row) : { id });
	}
	return out;
}

/** Users → `contributors.jsonl`. */
export const renderContributors = (rows: Iterable<UserRow>) =>
	contributorList(rows)
		.map((c) => formatContributor(c) + '\n')
		.join('');
