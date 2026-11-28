import { searchKeys, searchText } from '../search/keys.ts';
import { canonicalWord, STATUSES, wordProblems, type Status, type Word } from '../words.ts';
import { all, first, insertRows, prepare, type Value } from './db.ts';
import {
	allEventsOfWord,
	transact,
	type EventDraft,
	type StoredEvent,
	type TransactOptions
} from './events.ts';

export interface Entry {
	word: Word;
	version: number;
	lastEvent: number;
	needsSplit: boolean;
	updatedAt: string;
}

interface WordRow extends Record<string, unknown> {
	id: number;
	doc: string;
	version: number;
	last_event: number;
	needs_split: number;
	updated_at: string;
}

const SELECT = 'SELECT id, doc, version, last_event, needs_split, updated_at FROM words';

const fromRow = (r: WordRow): Entry => ({
	word: JSON.parse(r.doc) as Word,
	version: r.version,
	lastEvent: r.last_event,
	needsSplit: r.needs_split === 1,
	updatedAt: r.updated_at
});

/** Several Cyrillic headwords may be several words, until someone rules on it. */
const needsSplit = (w: Word) => w.cyrillic.length > 1 && w.status !== 'ruled';

export const WORD_COLUMNS = [
	'id',
	'doc',
	'bichig',
	'status',
	'needs_split',
	'version',
	'last_event',
	'updated_at'
] as const;

/** The words row for an entry, in WORD_COLUMNS order. */
export const wordRow = (w: Word, version: number, lastEvent: number, at: string): Value[] => [
	w.id,
	JSON.stringify(w),
	w.bichig,
	w.status,
	needsSplit(w) ? 1 : 0,
	version,
	lastEvent,
	at
];

/** The entry's search keys, each once. */
export function keyRows(w: Word): [string, number, number][] {
	const seen = new Set<string>();
	const out: [string, number, number][] = [];
	for (const { key, rank } of searchKeys(w)) {
		const k = `${rank}\u0000${key}`;
		if (key === '' || seen.has(k)) continue;
		seen.add(k);
		out.push([key, w.id, rank]);
	}
	return out;
}

/** What writes an entry's rows in words, search_keys and search_text: a new one, or a change. */
function writeStatements(
	db: D1Database,
	w: Word,
	version: number,
	lastEvent: number,
	at: string
): D1PreparedStatement[] {
	const row = wordRow(w, version, lastEvent, at);
	const word =
		version === 1
			? prepare(
					db,
					`INSERT INTO words (${WORD_COLUMNS.join(', ')}) VALUES (${WORD_COLUMNS.map(() => '?').join(', ')})`,
					row
				)
			: prepare(
					db,
					`UPDATE words SET doc = ?, bichig = ?, status = ?, needs_split = ?, version = ?,
					last_event = ?, updated_at = ? WHERE id = ? AND version = ?`,
					[...row.slice(1), w.id, version - 1]
				);
	return [
		word,
		prepare(db, 'DELETE FROM search_keys WHERE word_id = ?', [w.id]),
		...insertRows(db, 'search_keys', ['key', 'word_id', 'rank'], keyRows(w)),
		prepare(db, 'DELETE FROM search_text WHERE rowid = ?', [w.id]),
		prepare(db, 'INSERT INTO search_text (rowid, word_id, text) VALUES (?, ?, ?)', [
			w.id,
			w.id,
			searchText(w)
		])
	];
}

export async function getEntry(db: D1Database, id: number): Promise<Entry | null> {
	const row = await first<WordRow>(db, `${SELECT} WHERE id = ?`, id);
	return row ? fromRow(row) : null;
}

export async function getEntries(db: D1Database, ids: readonly number[]) {
	const out = new Map<number, Entry>();
	const unique = [...new Set(ids)];
	for (let i = 0; i < unique.length; i += 100) {
		const chunk = unique.slice(i, i + 100);
		const rows = await all<WordRow>(
			db,
			`${SELECT} WHERE id IN (${chunk.map(() => '?').join(', ')})`,
			...chunk
		);
		for (const r of rows) out.set(r.id, fromRow(r));
	}
	return out;
}

/** Every entry spelled `bichig`, exactly, by number. */
export const entriesByBichig = async (db: D1Database, bichig: string) =>
	(await all<WordRow>(db, `${SELECT} WHERE bichig = ? ORDER BY id`, bichig)).map(fromRow);

// Indexed by `words_replaced_by`; a query uses that index only with this very expression.
const REPLACED_BY = "json_extract(doc, '$.replacedBy')";

/** The entries `replacedBy` this one, by number. */
export const entriesReplacedBy = async (db: D1Database, id: number) =>
	(await all<WordRow>(db, `${SELECT} WHERE ${REPLACED_BY} = ? ORDER BY id`, id)).map(fromRow);

/** The entries ruled last, newest ruling first (`words_status` narrows them to the ruled). */
export const recentlyRuled = async (db: D1Database, limit: number) =>
	(
		await all<WordRow>(
			db,
			`${SELECT} WHERE status = 'ruled' ORDER BY json_extract(doc, '$.review.date') DESC, id DESC LIMIT ?`,
			limit
		)
	).map(fromRow);

/** Every event of the entry, newest first. */
export const history = (db: D1Database, id: number) => allEventsOfWord(db, id);

/**
 * How many entries there are, by status. `words` is the number of words the dictionary
 * holds, every entry but the rejected ones: the one count every page shows.
 */
export type Counts = Record<Status, number> & { total: number; words: number; needsSplit: number };

export async function counts(db: D1Database): Promise<Counts> {
	const [byStatus, split] = await db.batch<Record<string, number | string>>([
		db.prepare('SELECT status, COUNT(*) AS n FROM words GROUP BY status'),
		db.prepare('SELECT COUNT(*) AS n FROM words WHERE needs_split = 1')
	]);
	const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Counts;
	out.total = 0;
	for (const r of byStatus.results) {
		out[r.status as Status] = r.n as number;
		out.total += r.n as number;
	}
	out.words = out.total - out.rejected;
	out.needsSplit = (split.results[0]?.n as number) ?? 0;
	return out;
}

export type WordInput = Omit<Word, 'id'> & { id?: number };

export type Change =
	| {
			type: 'word.create';
			actor: number;
			doc: WordInput;
			reason?: string | null;
			suggestionId?: number | null;
	  }
	| {
			type: 'word.edit';
			actor: number;
			id: number;
			doc: WordInput;
			expectedVersion?: number;
			reason?: string | null;
			suggestionId?: number | null;
	  }
	| {
			/** `doc` is what stays in the entry; `into` becomes a new entry. */
			type: 'word.split';
			actor: number;
			id: number;
			doc: WordInput;
			into: WordInput;
			expectedVersion?: number;
			reason?: string | null;
			suggestionId?: number | null;
	  };

export interface Changed {
	id: number;
	version: number;
	event: StoredEvent;
	/** The new entry of a split. */
	into?: { id: number; event: StoredEvent };
}

export type EntryErrorCode = 'not-found' | 'conflict' | 'invalid';

export class EntryError extends Error {
	readonly code: EntryErrorCode;
	readonly problems: string[];
	constructor(code: EntryErrorCode, problems: string[] = []) {
		super(problems.length > 0 ? `${code}: ${problems.join('; ')}` : code);
		this.code = code;
		this.problems = problems;
	}
}

const needle = (bichig: string) => `"bichig":${JSON.stringify(bichig)}`;

/**
 * What the export's checks would refuse across entries, for the words of one change, judged
 * against every other entry as it stands. `prior` is each changed word as it was.
 */
async function crossProblems(
	db: D1Database,
	changed: readonly Word[],
	prior: ReadonlyMap<number, Word>
): Promise<string[]> {
	const out: string[] = [];
	const mine = new Map(changed.map((w) => [w.id, w]));
	const live = (w: Word) => w.status !== 'rejected';

	for (const w of changed) {
		if (w.replacedBy !== undefined) {
			const target = mine.get(w.replacedBy) ?? (await getEntry(db, w.replacedBy))?.word;
			if (w.replacedBy === w.id) out.push('an entry cannot replace itself');
			else if (!target) out.push(`replacedBy ${w.replacedBy}, which does not exist`);
			else if (!live(target)) out.push(`replacedBy ${w.replacedBy}, which is rejected`);
		}
		if (w.review) {
			const by = await first(db, 'SELECT id FROM users WHERE id = ?', w.review.by);
			if (!by) out.push(`reviewed by contributor ${w.review.by}, who does not exist`);
		}
		if (!live(w)) {
			const was = prior.get(w.id);
			if (was && live(was)) {
				const pointing = await all<{ id: number }>(
					db,
					`SELECT id FROM words WHERE ${REPLACED_BY} = ?`,
					w.id
				);
				for (const { id } of pointing) {
					if (!mine.has(id))
						out.push(`entry ${id} is replaced by this one, so it cannot be rejected`);
				}
			}
			continue;
		}
		for (const m of w.misspellings ?? []) {
			const words = await all<{ id: number }>(
				db,
				"SELECT id FROM words WHERE bichig = ? AND status != 'rejected'",
				m.bichig
			);
			const clash = [
				...words.filter(({ id }) => !mine.has(id)).map(({ id }) => id),
				...changed.filter((o) => o.id !== w.id && live(o) && o.bichig === m.bichig).map((o) => o.id)
			];
			for (const id of clash) out.push(`misspelling ${m.roman} is entry ${id}`);
		}
		const was = prior.get(w.id);
		if (!was || was.bichig !== w.bichig || !live(was)) {
			const rows = await all<{ id: number; doc: string }>(
				db,
				"SELECT id, doc FROM words WHERE status != 'rejected' AND instr(doc, ?) > 0",
				needle(w.bichig)
			);
			const others = [
				...rows.filter(({ id }) => !mine.has(id)).map((r) => JSON.parse(r.doc) as Word),
				...changed.filter((o) => o.id !== w.id && live(o))
			];
			for (const o of others) {
				if (o.misspellings?.some((m) => m.bichig === w.bichig)) {
					out.push(`entry ${o.id} lists this spelling as a misspelling`);
				}
			}
		}
	}
	return out;
}

function prepareWord(input: WordInput, id: number): { word: Word; problems: string[] } {
	if (input.id !== undefined && input.id !== id) {
		return { word: input as Word, problems: [`doc.id ${input.id} is not ${id}`] };
	}
	const word = canonicalWord({ ...input, id });
	return { word, problems: wordProblems(word) };
}

export interface EntryPlan {
	/** The changes' events, in the order of `changes`; a split has two. */
	events: EventDraft[];
	/** What writes the entries, given exactly these events as appended. */
	statements: (events: readonly StoredEvent[]) => D1PreparedStatement[];
	/** Per change: the entry, its version after, and a split's new entry. */
	changed: { id: number; version: number; intoId?: number }[];
}

/**
 * Validates changes to distinct entries, alone and against the rest and each other, and plans
 * their events and writes, for a caller that appends them with events of its own inside
 * `transact`. Throws EntryError as changeEntry does. Reads the database: call it within the
 * plan, so a lost race reads again.
 */
export async function planEntryChanges(
	db: D1Database,
	changes: readonly Change[]
): Promise<EntryPlan> {
	const prior = new Map<number, Word>();
	const words: Word[] = [];
	const problems: string[] = [];
	const planned: { change: Change; id: number; version: number; main: Word; into?: Word }[] = [];
	let free = 0;
	const allocate = async () => {
		if (free === 0) free = await nextId(db);
		return free++;
	};
	const several = changes.length > 1;

	for (const change of changes) {
		let id: number;
		let version = 1;
		if (change.type === 'word.create') {
			id = await allocate();
		} else {
			if (prior.has(change.id)) throw new Error(`entry ${change.id} changed twice in one plan`);
			const entry = await getEntry(db, change.id);
			if (!entry) throw new EntryError('not-found', several ? [`entry ${change.id}`] : []);
			if (change.expectedVersion !== undefined && change.expectedVersion !== entry.version) {
				throw new EntryError('conflict', [
					`entry ${change.id} is at version ${entry.version}, not ${change.expectedVersion}`
				]);
			}
			id = change.id;
			version = entry.version + 1;
			prior.set(id, entry.word);
		}
		const at = several ? `entry ${id}: ` : '';
		const main = prepareWord(change.doc, id);
		words.push(main.word);
		problems.push(...main.problems.map((p) => at + p));
		const item: (typeof planned)[number] = { change, id, version, main: main.word };
		if (change.type === 'word.split') {
			const into = prepareWord(change.into, await allocate());
			words.push(into.word);
			problems.push(...into.problems.map((p) => `${at}new entry: ${p}`));
			item.into = into.word;
		}
		planned.push(item);
	}
	if (problems.length === 0) problems.push(...(await crossProblems(db, words, prior)));
	if (problems.length > 0) throw new EntryError('invalid', problems);

	const events: EventDraft[] = [];
	for (const { change, id, version, main, into } of planned) {
		const common = {
			actor: change.actor,
			reason: change.reason ?? null,
			suggestionId: change.suggestionId ?? null
		};
		events.push({
			...common,
			type: change.type,
			wordId: id,
			data:
				change.type === 'word.create'
					? { doc: main }
					: change.type === 'word.edit'
						? { doc: main, version }
						: { doc: main, into: into?.id }
		});
		if (into) {
			events.push({
				...common,
				type: 'word.create',
				wordId: into.id,
				data: { doc: into, from: id }
			});
		}
	}
	return {
		events,
		statements: (evs) => {
			const out: D1PreparedStatement[] = [];
			let i = 0;
			for (const { version, main, into } of planned) {
				const e = evs[i++];
				out.push(...writeStatements(db, main, version, e.id, e.at));
				if (into) {
					const f = evs[i++];
					out.push(...writeStatements(db, into, 1, f.id, f.at));
				}
			}
			return out;
		},
		changed: planned.map(({ id, version, into }) =>
			into ? { id, version, intoId: into.id } : { id, version }
		)
	};
}

/**
 * Creates, edits or splits an entry: validated alone and against the others, written to words,
 * search_keys and search_text with its event in one batch. A stale `expectedVersion` is a
 * conflict, and so is an entry that changed while this one was being written.
 */
export async function changeEntry(
	db: D1Database,
	change: Change,
	options: TransactOptions = {}
): Promise<Changed> {
	const { events, result } = await transact(
		db,
		async () => {
			const plan = await planEntryChanges(db, [change]);
			return { events: plan.events, statements: plan.statements, result: plan.changed[0] };
		},
		options
	);
	const out: Changed = { id: result.id, version: result.version, event: events[0] };
	if (result.intoId !== undefined) out.into = { id: result.intoId, event: events[1] };
	return out;
}

const nextId = async (db: D1Database) =>
	((await first<{ n: number | null }>(db, 'SELECT MAX(id) AS n FROM words'))?.n ?? 0) + 1;
