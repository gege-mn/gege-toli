// The definitions of the entries, which stand in a table of their own as they do in the
// repository: `definitions/`, never part of an entry or its export. `definitions` has what stands
// under each entry, `definition_versions` every version of those changed or added on the site.

import { cut } from '../cut.ts';
import {
	FIRST_OWN,
	versionText,
	type CreditedDefinition,
	type Definition,
	type DefinitionDoc,
	type DefinitionVersion
} from '../definitions.ts';
import { sha256Hex } from '../events/hash.ts';
import { senseOf } from '../search/sql.ts';
import { all, first, insertRows, prepare, type Value } from './db.ts';
import type { EventDraft, StoredEvent } from './events.ts';

export const DEFINITION_COLUMNS = ['word_id', 'n', 'doc', 'version', 'writers'] as const;

/** A definition's rows, in DEFINITION_COLUMNS order: one under each entry it defines. */
export function definitionRows(
	definition: Definition & Partial<Pick<CreditedDefinition, 'version' | 'writers'>>
): Value[][] {
	const { n, cyrillic, homonym, words, senses, version = 1, writers = [] } = definition;
	const doc = JSON.stringify({ n, cyrillic, homonym, senses });
	return words.map((id) => [id, n, doc, version, JSON.stringify(writers)]);
}

export const VERSION_COLUMNS = ['n', 'version', 'event', 'writers', 'doc'] as const;

/** A version's row, in VERSION_COLUMNS order, with the event that made it. */
export const versionRow = (v: DefinitionVersion, event: number | null): Value[] => [
	v.n,
	v.version,
	event,
	JSON.stringify(v.writers),
	JSON.stringify({
		words: v.words,
		cyrillic: v.cyrillic,
		homonym: v.homonym,
		senses: v.senses
	} satisfies DefinitionDoc)
];

interface VersionRow {
	n: number;
	version: number;
	writers: string;
	doc: string;
}

const fromRow = ({ n, version, writers, doc }: VersionRow): DefinitionVersion => ({
	n,
	version,
	writers: JSON.parse(writers) as number[],
	...(JSON.parse(doc) as DefinitionDoc)
});

/** How much of a first sense a list shows. */
export const GIST = 80;

/**
 * An entry's definitions in the order of the set. The table keeps each under every entry it
 * defines, so `words` names this entry alone.
 */
export async function definitionsOf(db: D1Database, wordId: number): Promise<CreditedDefinition[]> {
	const rows = await all<VersionRow>(
		db,
		'SELECT n, version, writers, doc FROM definitions WHERE word_id = ? ORDER BY n',
		wordId
	);
	return rows.map((r) => ({
		...(JSON.parse(r.doc) as Omit<Definition, 'words'>),
		words: [wordId],
		version: r.version,
		writers: JSON.parse(r.writers) as number[]
	}));
}

/** The definition as it stands under its entries, which is all there is of one never changed. */
async function shown(db: D1Database, n: number): Promise<DefinitionVersion | null> {
	const rows = await all<VersionRow & { word_id: number }>(
		db,
		'SELECT word_id, n, version, writers, doc FROM definitions WHERE n = ? ORDER BY word_id',
		n
	);
	if (rows.length === 0) return null;
	const { cyrillic, homonym, senses } = JSON.parse(rows[0].doc) as Omit<Definition, 'words'>;
	return {
		n,
		version: rows[0].version,
		writers: JSON.parse(rows[0].writers) as number[],
		words: rows.map((r) => r.word_id),
		cyrillic,
		...(homonym !== undefined && { homonym }),
		senses
	};
}

/** A definition's latest version, without senses once it was taken out; null for no such number. */
export async function latestDefinition(
	db: D1Database,
	n: number
): Promise<DefinitionVersion | null> {
	const row = await first<VersionRow>(
		db,
		`SELECT n, version, writers, doc FROM definition_versions
		WHERE n = ? ORDER BY version DESC LIMIT 1`,
		n
	);
	return row ? fromRow(row) : shown(db, n);
}

/** A definition as it was in one of its versions. */
export async function definitionAt(
	db: D1Database,
	n: number,
	version: number
): Promise<DefinitionVersion | null> {
	const row = await first<VersionRow>(
		db,
		'SELECT n, version, writers, doc FROM definition_versions WHERE n = ? AND version = ?',
		n,
		version
	);
	if (row) return fromRow(row);
	const now = await shown(db, n);
	return now?.version === version ? now : null;
}

export const versionKey = (n: number, version: number) => `${n}:${version}`;

/** Several versions at once, by `versionKey`, of definitions that were changed or added here. */
export async function definitionVersions(
	db: D1Database,
	wanted: readonly (readonly [n: number, version: number])[]
): Promise<Map<string, DefinitionVersion>> {
	if (wanted.length === 0) return new Map();
	const rows = await all<VersionRow>(
		db,
		`SELECT v.n, v.version, v.writers, v.doc FROM json_each(?) AS asked
		CROSS JOIN definition_versions AS v ON v.n = json_extract(asked.value, '$[0]')
			AND v.version = json_extract(asked.value, '$[1]')`,
		JSON.stringify(wanted)
	);
	return new Map(rows.map((r) => [versionKey(r.n, r.version), fromRow(r)]));
}

/**
 * What has been said under an entry, but by definition `except`: every version of toli.query.mn's
 * definitions that are or were there, since all of it is under that set's licence whoever changed
 * it, and those written here as they stand.
 */
export async function saidUnder(
	db: D1Database,
	wordId: number,
	except: number
): Promise<Pick<DefinitionVersion, 'n' | 'senses'>[]> {
	const standing = (await definitionsOf(db, wordId)).filter(({ n }) => n !== except);
	const changed = await all<VersionRow>(
		db,
		`SELECT n, version, writers, doc FROM definition_versions
		WHERE n < ${FIRST_OWN} AND EXISTS (SELECT 1 FROM json_each(doc, '$.words') WHERE value = ?)`,
		wordId
	);
	return [...standing, ...changed.map(fromRow)];
}

/**
 * toli.query.mn's definitions under any entry, as they stand and in every version, that have both
 * strings of one of `pairs` in them, letter for letter. Reads the whole set, some 6.5 MB, once.
 */
export const setWith = async (
	db: D1Database,
	pairs: readonly (readonly [string, string])[]
): Promise<Pick<DefinitionVersion, 'n' | 'senses'>[]> =>
	(
		await all<Pick<VersionRow, 'n' | 'doc'>>(
			db,
			`WITH sought (a, b) AS MATERIALIZED (
				SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)
			)
			SELECT n, doc FROM (
				SELECT n, doc FROM definitions WHERE n < ${FIRST_OWN}
				UNION ALL SELECT n, doc FROM definition_versions WHERE n < ${FIRST_OWN}
			) AS said
			WHERE EXISTS (SELECT 1 FROM sought WHERE instr(said.doc, a) AND instr(said.doc, b))`,
			JSON.stringify(pairs)
		)
	).map(({ n, doc }) => ({ n, senses: (JSON.parse(doc) as DefinitionDoc).senses }));

/** The number a new definition takes: read within the plan of its event, so that no two take it. */
export async function nextDefinition(db: D1Database): Promise<number> {
	const row = await first<{ n: number | null }>(
		db,
		'SELECT MAX(n) AS n FROM definition_versions WHERE n >= ?',
		FIRST_OWN
	);
	return (row?.n ?? FIRST_OWN - 1) + 1;
}

export interface VersionPlan {
	/** Its number, version and hash, and never its text: the log is under CC BY 4.0. */
	event: EventDraft;
	/** What writes the version, given its event as appended. */
	statements: (event: StoredEvent) => D1PreparedStatement[];
}

/** Makes `next` the version that stands after `before`, or the first of a new definition. */
export async function planVersion(
	db: D1Database,
	before: DefinitionVersion | null,
	next: DefinitionVersion,
	by: Pick<EventDraft, 'actor' | 'wordId' | 'suggestionId' | 'reason'>
): Promise<VersionPlan> {
	const { n, version, senses } = next;
	const type = !before
		? 'definition.add'
		: senses.length === 0
			? 'definition.remove'
			: 'definition.edit';
	return {
		event: { ...by, type, data: { n, version, sha256: await sha256Hex(versionText(next)) } },
		statements: (event) => [
			// Of the set's own, the first version has no event and is kept once it is changed.
			...(before?.version === 1
				? insertRows(
						db,
						'definition_versions',
						VERSION_COLUMNS,
						[versionRow(before, null)],
						'INSERT OR IGNORE'
					)
				: []),
			...insertRows(db, 'definition_versions', VERSION_COLUMNS, [versionRow(next, event.id)]),
			prepare(db, 'DELETE FROM definitions WHERE n = ?', [n]),
			...(senses.length > 0
				? insertRows(db, 'definitions', DEFINITION_COLUMNS, definitionRows(next))
				: [])
		]
	};
}

/** What each entry means in a line: its first sense with any text, by number. */
export async function gists(
	db: D1Database,
	ids: readonly number[],
	max = GIST
): Promise<Map<number, string>> {
	if (ids.length === 0) return new Map();
	const rows = await all<{ id: number; text: string | null }>(
		db,
		`SELECT ids.value AS id, ${senseOf('ids.value')} AS text FROM json_each(?) AS ids`,
		JSON.stringify(ids)
	);
	return new Map(rows.flatMap(({ id, text }) => (text === null ? [] : [[id, cut(text, max)]])));
}
