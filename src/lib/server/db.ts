export type Value = string | number | null;

/** D1's limits: bound parameters and bytes per statement, queries per Worker invocation. */
export const LIMITS = {
	params: 100,
	statementBytes: 100_000,
	queries: 1_000
} as const;

const bytes = (text: string) => new TextEncoder().encode(text).length;

export const prepare = (db: D1Database, sql: string, params: readonly Value[] = []) =>
	params.length > 0 ? db.prepare(sql).bind(...params) : db.prepare(sql);

export const first = <T>(db: D1Database, sql: string, ...params: Value[]) =>
	prepare(db, sql, params).first<T>();

export const all = async <T>(db: D1Database, sql: string, ...params: Value[]) =>
	(await prepare(db, sql, params).all<T>()).results;

export const run = (db: D1Database, sql: string, ...params: Value[]) =>
	prepare(db, sql, params).run();

/**
 * Multi-row INSERTs for `rows`, split so that no statement binds more than 100 parameters or
 * runs past 100 KB. `verb` may be `INSERT OR IGNORE` and the like.
 */
export function insertRows(
	db: D1Database,
	table: string,
	columns: readonly string[],
	rows: readonly (readonly Value[])[],
	verb = 'INSERT'
): D1PreparedStatement[] {
	if (columns.length > LIMITS.params) throw new Error(`${table}: too many columns`);
	const head = `${verb} INTO ${table} (${columns.join(', ')}) VALUES `;
	const tuple = `(${columns.map(() => '?').join(', ')})`;
	const out: D1PreparedStatement[] = [];
	let params: Value[] = [];
	let size = bytes(head);
	let count = 0;
	const flush = () => {
		if (count === 0) return;
		out.push(prepare(db, head + Array(count).fill(tuple).join(', '), params));
		params = [];
		size = bytes(head);
		count = 0;
	};
	for (const row of rows) {
		if (row.length !== columns.length) throw new Error(`${table}: a row of the wrong width`);
		const rowSize =
			bytes(tuple) +
			2 +
			row.reduce<number>((n, v) => n + (typeof v === 'string' ? bytes(v) : 8), 0);
		if (rowSize + bytes(head) > LIMITS.statementBytes)
			throw new Error(`${table}: a row over 100 KB`);
		if (params.length + row.length > LIMITS.params || size + rowSize > LIMITS.statementBytes) {
			flush();
		}
		params.push(...row);
		size += rowSize;
		count++;
	}
	flush();
	return out;
}

/** Runs statements as one atomic batch, refusing more than one invocation may run. */
export async function batch(db: D1Database, statements: D1PreparedStatement[]) {
	if (statements.length === 0) return [];
	if (statements.length > LIMITS.queries) {
		throw new Error(`a batch of ${statements.length} statements is over D1's limit`);
	}
	return db.batch(statements);
}

/**
 * Runs statements in batches of `size`, one after another. Each batch is atomic; the whole is
 * not. For bulk work that can be resumed, never for a change that must land whole.
 */
export async function batchInChunks(db: D1Database, statements: D1PreparedStatement[], size = 200) {
	for (let i = 0; i < statements.length; i += size) {
		await db.batch(statements.slice(i, i + size));
	}
}

export interface Page<T> {
	items: T[];
	/** Pass as `before` (newest-first) or `after` (oldest-first) for the next page; null at the end. */
	next: number | null;
}

/**
 * Keyset paging on an integer column. `sql` holds `{where}` after its last placeholder; it
 * becomes `<key> < ?` (newest first, the default, from `before`) or `<key> > ?` (oldest first,
 * when `after` is given), and the ORDER BY and LIMIT are appended.
 */
export async function page<T extends Record<string, unknown>>(
	db: D1Database,
	sql: string,
	params: Value[],
	options: { key?: string; before?: number | null; after?: number | null; limit?: number } = {}
): Promise<Page<T>> {
	const key = options.key ?? 'id';
	const limit = Math.max(1, Math.min(options.limit ?? 50, 1000));
	const newestFirst = options.after === undefined || options.after === null;
	const bound = newestFirst ? (options.before ?? Number.MAX_SAFE_INTEGER) : options.after;
	const query = sql.replace('{where}', `${key} ${newestFirst ? '<' : '>'} ?`);
	const items = await all<T>(
		db,
		`${query} ORDER BY ${key} ${newestFirst ? 'DESC' : 'ASC'} LIMIT ?`,
		...params,
		bound as number,
		limit + 1
	);
	const more = items.length > limit;
	if (more) items.pop();
	const last = items.at(-1);
	return { items, next: more && last ? (last[key] as number) : null };
}

/** Every row, oldest first, a page at a time: for exports and checks that read a whole table. */
export async function* scan<T extends Record<string, unknown>>(
	db: D1Database,
	sql: string,
	params: Value[] = [],
	options: { key?: string; size?: number; from?: number } = {}
): AsyncGenerator<T[]> {
	let after = (options.from ?? 1) - 1;
	for (;;) {
		const { items, next } = await page<T>(db, sql, params, {
			key: options.key,
			after,
			limit: options.size ?? 1000
		});
		if (items.length > 0) yield items;
		if (next === null) return;
		after = next;
	}
}
