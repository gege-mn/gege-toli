// Import this module only with `await import()`, from the monthly job: it pulls in sql.js.
import initSqlJs from 'sql.js/dist/sql-wasm-browser.js';
import type { SqlJsStatic, Statement } from 'sql.js';
import { fullName, type Contributor } from '../../contributors.ts';
import { lies } from '../../within.ts';
import type { Word } from '../../words.ts';
import { sortWords } from './shards.ts';

// No index beyond the keys, and not the event log: the file has to fit in a Worker's memory
// (`SQLITE_BYTES`), a scan of every entry takes milliseconds, and the log is a download of its own.
const SCHEMA = `
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) WITHOUT ROWID;

CREATE TABLE words (
  id           INTEGER PRIMARY KEY,
  lang         TEXT NOT NULL,
  bichig       TEXT NOT NULL,
  roman        TEXT NOT NULL,
  en           TEXT,
  kind         TEXT NOT NULL,
  code         TEXT,
  bearers      INTEGER,
  status       TEXT NOT NULL,
  unstable_n   INTEGER NOT NULL DEFAULT 0,
  variant_of   INTEGER REFERENCES words (id),
  replaced_by  INTEGER REFERENCES words (id)
);

CREATE TABLE reviews (
  word_id     INTEGER NOT NULL REFERENCES words (id),
  position    INTEGER NOT NULL,
  contributor INTEGER NOT NULL REFERENCES contributors (id),
  date        TEXT NOT NULL,
  basis       TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;

CREATE TABLE cyrillic (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  position INTEGER NOT NULL,
  spelling TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;

CREATE TABLE short (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  position INTEGER NOT NULL,
  spelling TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;

CREATE TABLE pos (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  position INTEGER NOT NULL,
  pos      TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;

CREATE TABLE names (
  word_id INTEGER NOT NULL REFERENCES words (id),
  name_of TEXT NOT NULL,
  PRIMARY KEY (word_id, name_of)
) WITHOUT ROWID;

CREATE TABLE lies_in (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  name_of  TEXT NOT NULL,
  place_id INTEGER NOT NULL REFERENCES words (id),
  PRIMARY KEY (word_id, name_of, place_id)
) WITHOUT ROWID;

CREATE TABLE origin (
  word_id  INTEGER NOT NULL REFERENCES words (id),
  position INTEGER NOT NULL,
  lang     TEXT NOT NULL,
  PRIMARY KEY (word_id, position)
) WITHOUT ROWID;

CREATE TABLE misspellings (
  word_id INTEGER NOT NULL REFERENCES words (id),
  bichig  TEXT NOT NULL,
  roman   TEXT NOT NULL,
  PRIMARY KEY (word_id, bichig)
) WITHOUT ROWID;

CREATE TABLE contributors (
  id       INTEGER PRIMARY KEY,
  name     TEXT,
  bichig   TEXT,
  cyrillic TEXT,
  latin    TEXT
);
`;

export interface SqliteInput {
	words: Iterable<Word>;
	contributors: Iterable<Contributor>;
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
	/** The file's size so far, in bytes. */
	size(): number;
	/** Writes `meta`, commits, and returns the file. */
	finish(meta?: Record<string, string | number>): Uint8Array;
	/** Frees the database; call it in every case, after `finish` or instead of it. */
	close(): void;
}

/** Where the header of a SQLite file says how many pages it has. */
const HEADER_PAGES = 28;

/**
 * A database with the schema, whose file sql.js writes into `file`. Left to itself it moves the
 * file to a new array an eighth larger each time it is full, and copies it whole to export it:
 * up to four times the file in memory at once, much of it garbage. But it keeps what `slice` of
 * the bytes it opens returns, and writes there in place while there is room.
 */
function openInPlace(SQL: SqlJsStatic, room: number) {
	const empty = new SQL.Database();
	try {
		empty.exec('PRAGMA user_version = 1;' + SCHEMA);
		const image = empty.export();
		const file = new Uint8Array(Math.max(room, image.byteLength));
		file.set(image);
		Object.defineProperty(image, 'slice', { value: () => file });
		return { db: new SQL.Database(image), file };
	} finally {
		empty.close();
	}
}

/** `room` is how large the file may grow in place; past it, sql.js moves and copies it. */
export async function openSqlite(
	wasm: WebAssembly.Module,
	room = 1024 * 1024
): Promise<SqliteBuilder> {
	const { db, file } = openInPlace(await load(wasm), room);
	const statements: Statement[] = [];
	const prepare = (sql: string) => {
		const s = db.prepare(sql);
		statements.push(s);
		return s;
	};
	const free = () => statements.splice(0).forEach((s) => s.free());
	const pages = () => {
		const [count, bytes] = db
			.exec('PRAGMA page_count; PRAGMA page_size')
			.map((r) => Number(r.values[0][0]));
		return { count, size: count * bytes };
	};
	db.exec('BEGIN');
	const word = prepare('INSERT INTO words VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
	const review = prepare('INSERT INTO reviews VALUES (?, ?, ?, ?, ?)');
	const cyrillic = prepare('INSERT INTO cyrillic VALUES (?, ?, ?)');
	const short = prepare('INSERT INTO short VALUES (?, ?, ?)');
	const partOfSpeech = prepare('INSERT INTO pos VALUES (?, ?, ?)');
	const name = prepare('INSERT INTO names VALUES (?, ?)');
	const liesIn = prepare('INSERT INTO lies_in VALUES (?, ?, ?)');
	const origin = prepare('INSERT INTO origin VALUES (?, ?, ?)');
	const miss = prepare('INSERT INTO misspellings VALUES (?, ?, ?)');
	const person = prepare('INSERT INTO contributors VALUES (?, ?, ?, ?, ?)');
	let open = true;

	return {
		addWords(words) {
			for (const w of words) {
				word.run([
					w.id,
					w.lang,
					w.bichig,
					w.roman,
					w.en ?? null,
					w.kind,
					w.code ?? null,
					w.bearers ?? null,
					w.status,
					w.unstableN ? 1 : 0,
					w.variantOf ?? null,
					w.replacedBy ?? null
				]);
				w.reviews?.forEach((r, i) => review.run([w.id, i + 1, r.by, r.date, r.basis]));
				w.cyrillic.forEach((c, i) => cyrillic.run([w.id, i + 1, c]));
				w.short?.forEach((s, i) => short.run([w.id, i + 1, s]));
				w.pos?.forEach((p, i) => partOfSpeech.run([w.id, i + 1, p]));
				for (const n of w.names ?? []) name.run([w.id, n]);
				for (const { name: of, place } of lies(w.within)) liesIn.run([w.id, of, place]);
				w.origin?.forEach((lang, i) => origin.run([w.id, i + 1, lang]));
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
		size: () => pages().size,
		finish(meta = {}) {
			const m = prepare('INSERT INTO meta VALUES (?, ?)');
			for (const [key, value] of Object.entries(meta)) m.run([key, String(value)]);
			free();
			db.exec('COMMIT');
			const { count, size } = pages();
			const inPlace =
				size <= file.byteLength && new DataView(file.buffer).getUint32(HEADER_PAGES) === count;
			return inPlace ? file.subarray(0, size) : db.export();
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
		return builder.finish(input.meta);
	} finally {
		builder.close();
	}
}
