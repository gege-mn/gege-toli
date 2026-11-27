import type { Contributor } from '../contributors.ts';
import { all } from './db.ts';

/** A contributor as the public pages show them: a name only for those shown by it. */
export interface Person {
	id: number;
	name: NonNullable<Contributor['name']> | null;
}

interface PersonRow extends Record<string, unknown> {
	id: number;
	name: string | null;
	display: string;
}

/**
 * The people with these numbers, by number. Only `id`, `name` and `display` are read; someone
 * shown by their number, or without a name yet, has none, and so does a number with no row.
 */
export async function people(
	db: D1Database,
	ids: Iterable<number | null | undefined>
): Promise<Record<number, Person>> {
	const wanted = [...new Set([...ids].filter((id): id is number => Number.isInteger(id)))];
	const out: Record<number, Person> = {};
	for (const id of wanted) out[id] = { id, name: null };
	for (let i = 0; i < wanted.length; i += 100) {
		const chunk = wanted.slice(i, i + 100);
		const rows = await all<PersonRow>(
			db,
			`SELECT id, name, display FROM users WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const row of rows) {
			out[row.id] = {
				id: row.id,
				name:
					row.display === 'named' && row.name
						? (JSON.parse(row.name) as NonNullable<Contributor['name']>)
						: null
			};
		}
	}
	return out;
}
