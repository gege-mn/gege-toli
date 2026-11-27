// Import this module only with `await import()`, from the monthly job: it pulls in sql.js.
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import type { SqlJsStatic, Statement } from 'sql.js';
import { fullName, type Contributor } from '../../contributors.ts';
import type { LogEvent } from '../../events/event.ts';
import type { Word } from '../../words.ts';
import { sortWords } from './shards.ts';

export const SCHEMA = `
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE words (
  id           INTEGER PRIMARY KEY,
  lang         TEXT NOT NULL,
  bichig       TEXT NOT NULL,
  roman        TEXT NOT NULL,
  kind         TEXT NOT NULL,
  pos          TEXT,
  status       TEXT NOT NULL,
  unstable_n   INTEGER NOT NULL DEFAULT 0,
  review_by    INTEGER REFERENCES contributors (id),
  review_date  TEXT,
  review_basis TEXT,
  replaced_by  INTEGER REFERENCES words (id)
);
CREATE INDEX words_bichig ON words (bichig, id);
CREATE INDEX words_roman ON words (roman);
CREATE INDEX words_status ON words (status);

CREATE TABLE cyrillic (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  position INTEGER NOT NULL,
  spelling TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;
CREATE INDEX cyrillic_spelling ON cyrillic (spelling, word_id);

CREATE TABLE misspellings (
  word_id INTEGER NOT NULL REFERENCES words (id),
  bichig  TEXT NOT NULL,
  roman   TEXT NOT NULL,
  PRIMARY KEY (word_id, bichig)
) WITHOUT ROWID;
CREATE INDEX misspellings_bichig ON misspellings (bichig, word_id);

CREATE TABLE contributors (
  id       INTEGER PRIMARY KEY,
  name     TEXT,
  bichig   TEXT,
  cyrillic TEXT,
  latin    TEXT
);

CREATE TABLE events (
  id            INTEGER PRIMARY KEY,
  at            TEXT NOT NULL,
  actor         INTEGER NOT NULL REFERENCES contributors (id),
  type          TEXT NOT NULL,
  word_id       INTEGER,
  suggestion_id INTEGER,
  subject       INTEGER,
  data          TEXT NOT NULL,
  reason        TEXT,
  prev_hash     TEXT NOT NULL,
  hash          TEXT NOT NULL
);
CREATE INDEX events_word ON events (word_id, id);
CREATE INDEX events_actor ON events (actor, id);
CREATE INDEX events_type ON events (type, id);
`;

export interface SqliteInput {
	words: Iterable<Word>;
	contributors: Iterable<Contributor>;
	events: Iterable<LogEvent>;
	/** Written into `meta` as text: the export's event, hash, date and the like. */
	meta?: Record<string, string | number>;
}

let ready: Promise<SqlJsStatic> | undefined;

/**
 * `wasm` is sql.js's `dist/sql-wasm-browser.wasm` as a compiled module: a Worker cannot compile
 * WebAssembly from bytes, so it must come from a `.wasm` import.
 */
function load(wasm: WebAssembly.Module): Promise<SqlJsStatic> {
	ready ??= (async () => {
		// sql.js takes any WorkerGlobalScope for a browser worker and reads self.location.href,
		// which workerd does not define; it only needs a URL to resolve the .wasm we hand it anyway.
		const shim = 'WorkerGlobalScope' in globalThis && !('location' in globalThis);
		if (shim) {
			Object.defineProperty(globalThis, 'location', {
				value: { href: 'https://toli.invalid/' },
				configurable: true
			});
		}
		try {
			return await initSqlJs({
				instantiateWasm(imports, done) {
					void WebAssembly.instantiate(wasm, imports).then((instance) => done(instance));
					return {};
				}
			});
		} finally {
			if (shim) delete (globalThis as { location?: unknown }).location;
		}
	})();
	ready.catch(() => (ready = undefined));
	return ready;
}

/** A snapshot's SQLite file, filled a batch at a time so that no list of every row is held. */
export interface SqliteBuilder {
	/** Words are inserted as given; pass them in file order for a file in that order. */
	addWords(words: Iterable<Word>): void;
	addContributors(contributors: Iterable<Contributor>): void;
	addEvents(events: Iterable<LogEvent>): void;
	/** The file's size so far, in bytes. */
	size(): number;
	/** Writes `meta`, commits, and returns the file. */
	finish(meta?: Record<string, string | number>): Uint8Array;
	/** Frees the database; call it in every case, after `finish` or instead of it. */
	close(): void;
}

export async function openSqlite(wasm: WebAssembly.Module): Promise<SqliteBuilder> {
	const SQL = await load(wasm);
	const db = new SQL.Database();
	const statements: Statement[] = [];
	const prepare = (sql: string) => {
		const s = db.prepare(sql);
		statements.push(s);
		return s;
	};
	const free = () => statements.splice(0).forEach((s) => s.free());
	try {
		db.exec('PRAGMA user_version = 1;' + SCHEMA);
		db.exec('BEGIN');
	} catch (e) {
		db.close();
		throw e;
	}
	const word = prepare('INSERT INTO words VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
	const cyrillic = prepare('INSERT INTO cyrillic VALUES (?, ?, ?)');
	const miss = prepare('INSERT INTO misspellings VALUES (?, ?, ?)');
	const person = prepare('INSERT INTO contributors VALUES (?, ?, ?, ?, ?)');
	const event = prepare('INSERT INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
	let open = true;

	return {
		addWords(words) {
			for (const w of words) {
				word.run([
					w.id,
					w.lang,
					w.bichig,
					w.roman,
					w.kind,
					w.pos ?? null,
					w.status,
					w.unstableN ? 1 : 0,
					w.review?.by ?? null,
					w.review?.date ?? null,
					w.review?.basis ?? null,
					w.replacedBy ?? null
				]);
				w.cyrillic.forEach((c, i) => cyrillic.run([w.id, i + 1, c]));
				for (const m of w.misspellings ?? []) miss.run([w.id, m.bichig, m.roman]);
			}
		},
		addContributors(contributors) {
			for (const c of contributors) {
				const n = c.name;
				person.run([
					c.id,
					n ? JSON.stringify(n) : null,
					n ? fullName(n.bichig) : null,
					n?.cyrillic ? fullName(n.cyrillic) : null,
					n?.latin ? fullName(n.latin) : null
				]);
			}
		},
		addEvents(events) {
			for (const e of events) {
				event.run([
					e.id,
					e.at,
					e.actor,
					e.type,
					e.word ?? null,
					e.suggestion ?? null,
					e.subject ?? null,
					JSON.stringify(e.data),
					e.reason ?? null,
					e.prev,
					e.hash
				]);
			}
		},
		size() {
			const [pages, size] = db
				.exec('PRAGMA page_count; PRAGMA page_size')
				.map((r) => Number(r.values[0][0]));
			return pages * size;
		},
		finish(meta = {}) {
			const m = prepare('INSERT INTO meta VALUES (?, ?)');
			for (const [key, value] of Object.entries(meta)) m.run([key, String(value)]);
			free();
			db.exec('COMMIT');
			return db.export();
		},
		close() {
			if (!open) return;
			open = false;
			free();
			db.close();
		}
	};
}

/** The snapshot's SQLite file. */
export async function buildSqlite(
	input: SqliteInput,
	wasm: WebAssembly.Module
): Promise<Uint8Array> {
	const builder = await openSqlite(wasm);
	try {
		builder.addWords(sortWords(input.words));
		builder.addContributors(input.contributors);
		builder.addEvents(input.events);
		return builder.finish(input.meta);
	} finally {
		builder.close();
	}
}
