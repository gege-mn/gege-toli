import { checkContributors, type Contributor } from '../contributors.ts';
import {
	FIRST_OWN,
	type CreditedDefinition,
	type Definition,
	type DefinitionChange
} from '../definitions.ts';
import { checkChanges } from '../events/changes.ts';
import { GENESIS } from '../events/hash.ts';
import { checkWordFiles, type Word } from '../words.ts';
import type { Value } from './db.ts';
import { DEFINITION_COLUMNS, definitionRows, VERSION_COLUMNS, versionRow } from './definitions.ts';
import {
	KEY_COLUMNS,
	keyRows,
	REVIEW_COLUMNS,
	reviewRows,
	TEXT_COLUMNS,
	textRow,
	WORD_COLUMNS,
	wordRow
} from './entries.ts';
import { chain, COLUMNS, type Head } from './events.ts';
import { dayWords } from './today.ts';

export const SEED_AT = '2026-11-27T00:00:00.000Z';
const SEED_ACTOR = 1;

/** The lists the entries came in: the last number each had room for, and the day it was added. */
const LISTS = [
	{ upTo: 100_000, at: SEED_AT },
	{ upTo: 210_346, at: '2026-12-24T00:00:00.000Z' },
	{ upTo: Infinity, at: '2026-12-25T00:00:00.000Z' }
];

/** How many entries' events and rows are made at a time. */
const CHUNK = 2000;

/** Kept well under D1's 100 KB per statement. */
const STATEMENT_BYTES = 90_000;

const literal = (v: Value) =>
	v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`;

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** Writes multi-row INSERTs with literal values, each under the statement size limit. */
function insert(
	write: (sql: string) => void,
	table: string,
	columns: readonly string[],
	rows: Iterable<readonly Value[]>
) {
	const head = `INSERT INTO ${table} (${columns.join(', ')}) VALUES `;
	let tuples: string[] = [];
	let size = bytes(head);
	for (const row of rows) {
		const tuple = `(${row.map(literal).join(', ')})`;
		const n = bytes(tuple) + 2;
		if (tuples.length > 0 && size + n > STATEMENT_BYTES) {
			write(head + tuples.join(', ') + ';');
			tuples = [];
			size = bytes(head);
		}
		tuples.push(tuple);
		size += n;
	}
	if (tuples.length > 0) write(head + tuples.join(', ') + ';');
}

const parse = <T>(text: string) =>
	text
		.split('\n')
		.filter((line) => line !== '')
		.map((line) => JSON.parse(line) as T);

export interface Sources {
	/** `data/words`: each file's name and text. */
	words: ReadonlyMap<string, string>;
	/** `data/contributors.jsonl`. */
	contributors: string;
	/** `definitions/definitions.jsonl`, once there is one. */
	definitions?: string;
	/** `definitions/changes.jsonl`, once a definition has changed on the site. */
	changes?: string;
}

export interface Seeded {
	words: number;
	contributors: number;
	definitions: number;
	head: Head;
}

/**
 * What stands of each definition after its changes, in the order of the numbers, and the rows of
 * every version of those changed or written here. None has an event: the new log has none of them.
 */
function applyChanges(
	set: readonly Definition[],
	changes: readonly DefinitionChange[],
	live: ReadonlySet<number>
) {
	const first = new Map(set.map((d) => [d.n, { ...d, version: 1, writers: [] as number[] }]));
	const standing = new Map<number, CreditedDefinition>(first);
	const versions: Value[][] = [];
	for (const { n, version, writers, words, cyrillic, homonym, senses } of changes) {
		const before = first.get(n);
		if (n < FIRST_OWN && !before) throw new Error(`definition ${n} is changed, and not in the set`);
		if (before && version === 2) versions.push(versionRow(before, null));
		// `pnpm run definitions` ties the set anew and leaves the changes as they were written, so a
		// change is of the entries the set gives now: the next one on the site starts from these.
		const change = {
			n,
			version,
			writers,
			words: before?.words ?? words,
			cyrillic,
			homonym,
			senses
		};
		versions.push(versionRow(change, null));
		if (senses.length === 0) standing.delete(n);
		else standing.set(n, before ? change : { ...change, words: words.filter((w) => live.has(w)) });
	}
	return { definitions: [...standing.values()].sort((a, b) => a.n - b.n), versions };
}

/**
 * Writes the SQL that loads the repository's data into an empty, migrated database, a statement
 * at a time: the contributors as users (1 the owner), every entry with its search rows, one
 * `word.import` event per entry by contributor 1, the definitions as they stand after their
 * changes under the entries they define, and the words fit to be the word of the day. The events
 * are in the order of the lists the entries came in, then in file order: files by name, lines in
 * order. The same data gives the same statements and the same hashes.
 */
export async function writeSeed(sources: Sources, write: (sql: string) => void): Promise<Seeded> {
	const checked = checkContributors(sources.contributors);
	const problems = [...checked.problems, ...checkWordFiles(sources.words, checked.ids)];
	if (problems.length > 0) {
		throw new Error(`the data does not pass its checks:\n${problems.slice(0, 20).join('\n')}`);
	}

	const contributors = parse<Contributor>(sources.contributors);
	insert(
		write,
		'users',
		['id', 'role', 'name', 'display', 'created_at'],
		contributors.map((c) => [
			c.id,
			c.id === 1 ? 'owner' : 'contributor',
			c.name ? JSON.stringify(c.name) : null,
			c.name ? 'named' : 'numbered',
			SEED_AT
		])
	);

	const words = [...sources.words]
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
		.flatMap(([, text]) => parse<Word>(text));
	let head: Head = { id: 0, hash: GENESIS };
	let after = 0;
	for (const { upTo, at } of LISTS) {
		const list = words.filter((w) => w.id > after && w.id <= upTo);
		after = upTo;
		for (let i = 0; i < list.length; i += CHUNK) {
			const some = list.slice(i, i + CHUNK);
			const events = await chain(
				head,
				some.map((doc) => ({
					actor: SEED_ACTOR,
					type: 'word.import' as const,
					wordId: doc.id,
					data: { doc }
				})),
				at
			);
			const last = events[events.length - 1];
			head = { id: last.id, hash: last.hash };
			insert(
				write,
				'events',
				COLUMNS,
				events.map((e) => COLUMNS.map((c) => e[c]))
			);
			insert(
				write,
				'words',
				WORD_COLUMNS,
				some.map((w, n) => wordRow(w, 1, events[n].id, at))
			);
			insert(write, 'search_keys', KEY_COLUMNS, some.flatMap(keyRows));
			insert(write, 'reviews', REVIEW_COLUMNS, some.flatMap(reviewRows));
		}
	}
	// In the order of their numbers: FTS5 writes out what it holds whenever a number goes back.
	const texts = words.map(textRow).sort(([a], [b]) => Number(a) - Number(b));
	insert(write, 'search_text', TEXT_COLUMNS, texts);

	const ids = new Set(words.map((w) => w.id));
	const wrong = checkChanges(sources.changes ?? null, { contributors: checked.ids, words: ids });
	if (wrong.length > 0) {
		throw new Error(`the changes do not pass their checks:\n${wrong.slice(0, 20).join('\n')}`);
	}
	const { definitions, versions } = applyChanges(
		parse<Definition>(sources.definitions ?? ''),
		parse<DefinitionChange>(sources.changes ?? ''),
		new Set(words.filter((w) => w.status !== 'rejected').map((w) => w.id))
	);
	const defined = new Map<number, Definition[]>(words.map((w) => [w.id, []]));
	for (const definition of definitions) {
		for (const id of definition.words) {
			const list = defined.get(id);
			if (!list)
				throw new Error(`definition ${definition.n} is of entry ${id}, which is not there`);
			list.push(definition);
		}
	}
	insert(write, 'definitions', DEFINITION_COLUMNS, definitions.flatMap(definitionRows));
	insert(write, 'definition_versions', VERSION_COLUMNS, versions);
	insert(
		write,
		'day_words',
		['n', 'word_id'],
		dayWords(words, defined).map((id, n) => [n, id])
	);
	return {
		words: words.length,
		contributors: contributors.length,
		definitions: definitions.length,
		head
	};
}

/** The same SQL, held whole: for tests. */
export async function seed(
	words: ReadonlyMap<string, string>,
	contributors: string,
	definitions?: string,
	changes?: string
): Promise<Seeded & { statements: string[] }> {
	const statements: string[] = [];
	const seeded = await writeSeed({ words, contributors, definitions, changes }, (sql) => {
		statements.push(sql);
	});
	return { ...seeded, statements };
}
