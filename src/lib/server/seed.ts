import { checkContributors, type Contributor } from '../contributors.ts';
import { GENESIS } from '../events/hash.ts';
import { searchText } from '../search/keys.ts';
import { checkWordFiles, type Word } from '../words.ts';
import type { Value } from './db.ts';
import { keyRows, WORD_COLUMNS, wordRow } from './entries.ts';
import { chain, COLUMNS, type Head } from './events.ts';

export const SEED_AT = '2026-11-27T00:00:00.000Z';
export const SEED_ACTOR = 1;

/** Kept well under D1's 100 KB per statement. */
const STATEMENT_BYTES = 90_000;

export const literal = (v: Value) =>
	v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`;

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** Multi-row INSERTs with literal values, each under the statement size limit. */
export function insertSql(
	table: string,
	columns: readonly string[],
	rows: Iterable<readonly Value[]>
): string[] {
	const head = `INSERT INTO ${table} (${columns.join(', ')}) VALUES `;
	const out: string[] = [];
	let tuples: string[] = [];
	let size = bytes(head);
	for (const row of rows) {
		const tuple = `(${row.map(literal).join(', ')})`;
		const n = bytes(tuple) + 2;
		if (tuples.length > 0 && size + n > STATEMENT_BYTES) {
			out.push(head + tuples.join(', ') + ';');
			tuples = [];
			size = bytes(head);
		}
		tuples.push(tuple);
		size += n;
	}
	if (tuples.length > 0) out.push(head + tuples.join(', ') + ';');
	return out;
}

export interface Seed {
	statements: string[];
	words: number;
	contributors: number;
	head: Head;
}

/**
 * The SQL that loads the repository's data into an empty, migrated database: the contributors
 * as users (1 the owner), every entry with its search rows, and one `word.import` event per
 * entry by contributor 1 at SEED_AT, in file order: shards by name, lines in order. The same
 * data gives the same statements and the same hashes.
 */
export async function seed(
	wordFiles: ReadonlyMap<string, string>,
	contributorsText: string
): Promise<Seed> {
	const checked = checkContributors(contributorsText);
	const problems = [...checked.problems, ...checkWordFiles(wordFiles, checked.ids)];
	if (problems.length > 0) {
		throw new Error(`the data does not pass its checks:\n${problems.slice(0, 20).join('\n')}`);
	}

	const contributors = contributorsText
		.trimEnd()
		.split('\n')
		.map((line) => JSON.parse(line) as Contributor);
	const words: Word[] = [...wordFiles.keys()]
		.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
		.flatMap((file) =>
			(wordFiles.get(file) ?? '')
				.trimEnd()
				.split('\n')
				.map((line) => JSON.parse(line) as Word)
		);

	const rows = await chain(
		{ id: 0, hash: GENESIS },
		words.map((doc) => ({
			actor: SEED_ACTOR,
			type: 'word.import' as const,
			wordId: doc.id,
			data: { doc }
		})),
		SEED_AT
	);
	const last = rows.at(-1);

	const statements = [
		...insertSql(
			'users',
			['id', 'role', 'name', 'display', 'created_at'],
			contributors.map((c) => [
				c.id,
				c.id === 1 ? 'owner' : 'contributor',
				c.name ? JSON.stringify(c.name) : null,
				c.name ? 'named' : 'numbered',
				SEED_AT
			])
		),
		...insertSql(
			'events',
			COLUMNS,
			rows.map((r) => COLUMNS.map((c) => r[c]))
		),
		...insertSql(
			'words',
			WORD_COLUMNS,
			words.map((w, i) => wordRow(w, 1, rows[i].id, SEED_AT))
		),
		...insertSql('search_keys', ['key', 'word_id', 'rank'], words.flatMap(keyRows)),
		...insertSql(
			'search_text',
			['rowid', 'word_id', 'text'],
			words.map((w) => [w.id, w.id, searchText(w)])
		)
	];
	return {
		statements,
		words: words.length,
		contributors: contributors.length,
		head: last ? { id: last.id, hash: last.hash } : { id: 0, hash: GENESIS }
	};
}
