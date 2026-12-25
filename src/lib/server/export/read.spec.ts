import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Word } from '../../words';
import { run as exec } from '../db';
import { freshDb } from '../test/db';
import { fixture, load, readExport } from './fixture.test-helper';
import { exportHead, Moved, readUsers, wordsAsOf, type ExportHead } from './read';
import { runExport } from './run';
import { sortWords } from './shards';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());

const { words, contributors } = fixture(8);
const all = sortWords(
	[...words.values()].flatMap((t) =>
		t
			.trimEnd()
			.split('\n')
			.map((l) => JSON.parse(l) as Word)
	)
);
let head: ExportHead;

beforeEach(async () => {
	for (const t of ['events', 'words', 'reviews', 'search_keys', 'search_text', 'users']) {
		await exec(db, `DELETE FROM ${t}`);
	}
	await load(db, words, contributors);
	head = await exportHead(db);
});

/** The database, running `hook` once, just before the `n`th page of words is read. */
function racing(n: number, hook: () => Promise<unknown>): D1Database {
	let pages = 0;
	const statement = (s: D1PreparedStatement, isPage: boolean): D1PreparedStatement =>
		new Proxy(s, {
			get(t, prop) {
				if (prop === 'bind') {
					return (...args: unknown[]) => statement(t.bind(...args), isPage);
				}
				if (prop === 'all' && isPage) {
					return async () => {
						if (++pages === n) await hook();
						return t.all();
					};
				}
				const v: unknown = Reflect.get(t, prop);
				return typeof v === 'function' ? (v as () => unknown).bind(t) : v;
			}
		});
	return new Proxy(db, {
		get(t, prop) {
			if (prop === 'prepare') {
				return (sql: string) => statement(t.prepare(sql), sql.includes('ORDER BY bichig, id'));
			}
			const v: unknown = Reflect.get(t, prop);
			return typeof v === 'function' ? (v as () => unknown).bind(t) : v;
		}
	});
}

async function collect(d: D1Database, size: number) {
	const out: Word[] = [];
	for await (const page of wordsAsOf(d, head, size)) out.push(...page);
	return out;
}

/** Moves an entry's row to another spelling, as a change past the head would. */
const move = (w: Word, bichig: string) =>
	exec(db, 'UPDATE words SET bichig = ?, last_event = ? WHERE id = ?', bichig, head.id + 1, w.id);

describe('wordsAsOf', () => {
	it('yields every entry in file order, a page at a time', async () => {
		expect(await collect(db, 4)).toEqual(all);
		expect(await collect(db, 10_000)).toEqual(all);
	});

	it('notices an entry that moved behind the read while it read, and reads right again', async () => {
		const last = all[all.length - 1];
		const d = racing(2, () => move(last, ''));
		await expect(collect(d, 4)).rejects.toBeInstanceOf(Moved);
		expect(await collect(db, 4)).toEqual(all);
	});

	it('puts an entry that moved ahead of the read back where it stood', async () => {
		const last = all[all.length - 1];
		const middle = all[Math.floor(all.length / 2)];
		const d = racing(2, () => move(last, middle.bichig));
		expect(await collect(d, 4)).toEqual(all);
	});

	it('gives up on an entry that moved past where it stood, which a new read gets right', async () => {
		const ahead = all[10];
		const d = racing(2, () => move(ahead, all[all.length - 1].bichig + '\u1820'));
		await expect(collect(d, 4)).rejects.toBeInstanceOf(Moved);
		expect(await collect(db, 4)).toEqual(all);
	});
});

describe('runExport', () => {
	it('reads again when an entry moves under it, and writes the head it read', async () => {
		const last = all[all.length - 1];
		await runExport({ DB: racing(2, () => move(last, '')), FILES: files }, { pageSize: 4 });
		const out = await readExport(files);
		for (const [name, text] of words) expect(out.files.get(`words/${name}`)).toBe(text);
	});
});

describe('readUsers', () => {
	it('reads only the number, the name and how it is shown', async () => {
		await exec(db, "UPDATE users SET email = 'a@example.com', blocked_reason = 'x' WHERE id = 1");
		const rows = await readUsers(db, 1);
		expect(rows.map((r) => Object.keys(r).sort().join())).toEqual(['display,id,name']);
	});
});
