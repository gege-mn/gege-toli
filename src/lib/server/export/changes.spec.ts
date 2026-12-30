import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { formatDefinition, type Definition, type DefinitionVersion } from '../../definitions';
import { checkSync } from '../../events/sync';
import type { Word } from '../../words';
import { all, run as exec } from '../db';
import { definitionAt, definitionsOf, latestDefinition, planVersion } from '../definitions';
import { accept } from '../editorial/decisions';
import { changeDefinition, openDefinitionSuggestion } from '../editorial/definitions';
import { rollback } from '../editorial/rollback';
import { as, at, CARA, ED, reset, seed as entry, word } from '../editorial/test/fixtures';
import { appendEvents, transact } from '../events';
import { seed } from '../seed';
import { putDefinitions } from '../test/words';
import { freshDb } from '../test/db';
import { checkExport, fixture, readExport, recorded } from './fixture.test-helper';
import type { Head } from './head';
import { CHANGES_NAME, EXPORT_PREFIX, HEAD_KEY } from './keys';
import { runExport } from './run';

let db: D1Database;
let files: R2Bucket;
let dispose: () => Promise<void>;
beforeAll(async () => ({ db, files, dispose } = await freshDb()));
afterAll(() => dispose());

const { words, contributors } = fixture(8);
const entries = [...words.values()].flatMap((text) =>
	text
		.trimEnd()
		.split('\n')
		.map((line) => JSON.parse(line) as Word)
);
const [A, B] = entries.filter((w) => w.status !== 'rejected').map((w) => w.id);
const both = [A, B].sort((a, b) => a - b);
const REJECTED = entries.find((w) => w.status === 'rejected')!.id;

const SET: Definition[] = [
	{ n: 1, cyrillic: ['уул'], homonym: 1, words: both, senses: [{ text: 'өндөр газар' }] },
	{ n: 2, cyrillic: ['уул'], words: [A], senses: [{ text: 'овоо', examples: ['уул овоо'] }] },
	{ n: 3, cyrillic: ['ус'], words: [B], senses: [{ text: 'шингэн' }] }
];
const DEFINITIONS = SET.map((d) => formatDefinition(d) + '\n').join('');
const KEY = EXPORT_PREFIX + CHANGES_NAME;
const now = () => new Date('2026-12-31T03:00:00.000Z');

const TABLES = [
	'events',
	'words',
	'reviews',
	'search_keys',
	'search_text',
	'definitions',
	'definition_versions',
	'day_words',
	'users'
];

async function reseed(changes?: string) {
	for (const t of TABLES) await exec(db, `DELETE FROM ${t}`);
	const { statements } = await seed(words, contributors, DEFINITIONS, changes);
	await db.batch(statements.map((s) => db.prepare(s)));
}

beforeEach(async () => {
	for (const { key } of (await files.list()).objects) await files.delete(key);
	await reseed();
});

/** Makes the next version of a definition, as the site does; a new one where there is none. */
async function change(n: number, over: Partial<DefinitionVersion>): Promise<number> {
	const { events } = await transact(db, async () => {
		const before = await latestDefinition(db, n);
		const next = {
			...(before ?? { n, words: [A], cyrillic: ['уул'], senses: [] }),
			version: (before?.version ?? 0) + 1,
			writers: [...new Set([...(before?.writers ?? []), 1])],
			...over
		};
		const by = { actor: 1, wordId: next.words[0], reason: 'x' };
		const plan = await planVersion(db, before, next, by);
		return { events: [plan.event], statements: ([made]) => plan.statements(made) };
	});
	return events[0].id;
}

/** One of the set changed, taken out and put back; one changed; one taken out; two written here. */
async function changeAll() {
	await change(1, { senses: [{ text: 'их өндөр\u200Dгазар' }] });
	await change(100_001, { senses: [{ text: 'шинэ' }], words: [A, REJECTED].sort((a, b) => a - b) });
	await change(1, { senses: [] });
	await change(2, { senses: [{ text: 'овгор' }] });
	await change(1, { senses: SET[0].senses, writers: [] });
	await change(3, { senses: [] });
	await change(100_002, { senses: [{ text: 'бас нэг' }] });
	await change(100_002, { senses: [] });
}

const changesIn = async () => (await files.get(KEY))?.text();
const headIn = async () => JSON.parse((await (await files.get(HEAD_KEY))!.text()) ?? '') as Head;
const run = (options: object = {}) => runExport({ DB: db, FILES: files }, { now, ...options });

describe('the changes to the definitions', () => {
	it('are in neither the bucket nor the head while there are none', async () => {
		expect((await run()).definitions).toBe(0);
		expect(await files.head(KEY)).toBeNull();
		const { files: written, head } = await readExport(files);
		const { event, hash, at, exported, words, contributors, events, files: list } = await headIn();
		const fields = { event, hash, at, exported, words, contributors, events };
		const sums = list.map(({ name, bytes, sha256 }) => ({ name, bytes, sha256 }));
		expect(head).toBe(JSON.stringify({ ...fields, files: sums }, null, '\t') + '\n');
		expect(await checkExport(written, head)).toEqual([]);
	});

	it('go out a line an event, named apart in the head, and pass every check', async () => {
		await changeAll();
		const result = await run();
		expect(result).toMatchObject({ skipped: false, definitions: 8, removed: [] });
		const { files: written, head } = await readExport(files);
		expect(await checkExport(written, head)).toEqual([]);

		const text = written.get(CHANGES_NAME)!;
		const lines = text.trimEnd().split('\n');
		expect(lines.map((l) => (JSON.parse(l) as { event: number }).event)).toEqual(
			Array.from({ length: 8 }, (_, i) => entries.length + 1 + i)
		);
		expect(lines[0]).toBe(
			`{"event":${entries.length + 1},"n":1,"version":2,"writers":[1],"licence":"CC-BY-NC-SA-3.0",` +
				`"words":[${both.join()}],"cyrillic":["уул"],"homonym":1,"senses":[{"text":"их өндөр\\u200Dгазар"}]}`
		);
		const named = await headIn();
		expect(Object.keys(named).at(-1)).toBe('definitions');
		expect(named.definitions).toMatchObject({
			name: CHANGES_NAME,
			lines: 8,
			bytes: new TextEncoder().encode(text).length
		});
		expect(named.files.map((f) => f.name)).not.toContain(CHANGES_NAME);
		const log = [...written].filter(([name]) => !name.startsWith('definitions/'));
		for (const said of ['овгор', 'бас нэг', 'шинэ'])
			for (const [name, other] of log) expect(other.includes(said), name).toBe(false);
	});

	it('are the same however few are read at a time', async () => {
		await changeAll();
		await run();
		const whole = await changesIn();
		await files.delete(KEY);
		await run({ pageSize: 3 });
		expect(await changesIn()).toBe(whole);
	});

	it('leave out one made after the head was read', async () => {
		await changeAll();
		await run();
		const before = await changesIn();
		await files.delete(HEAD_KEY);
		// The database, where a definition is changed just before the changes are read.
		let raced = false;
		const late = (statement: D1PreparedStatement): D1PreparedStatement =>
			new Proxy(statement, {
				get(target, prop) {
					if (prop === 'bind') return (...args: unknown[]) => late(target.bind(...args));
					if (prop !== 'all') return Reflect.get(target, prop) as unknown;
					return async () => {
						if (!raced) await change(2, { senses: [{ text: 'дараа' }] });
						raced = true;
						return target.all();
					};
				}
			});
		const racing = new Proxy(db, {
			get(target, prop) {
				if (prop !== 'prepare') return Reflect.get(target, prop) as unknown;
				return (sql: string) => {
					const statement = target.prepare(sql);
					return sql.includes('FROM definition_versions v') ? late(statement) : statement;
				};
			}
		});
		await runExport({ DB: racing, FILES: files }, { now });
		expect(raced).toBe(true);
		expect(await changesIn()).toBe(before);
		expect((await headIn()).event).toBe(entries.length + 8);
		const out = await readExport(files);
		expect(await checkExport(out.files, out.head)).toEqual([]);

		await run();
		expect(await changesIn()).toMatch(/^[^]*дараа[^\n]*\n$/);
		expect((await changesIn())!.startsWith(before!)).toBe(true);
	});

	it('skip a night when they are there, and go out again when missing or cut short', async () => {
		await changeAll();
		await run();
		const whole = await changesIn();
		expect(await run()).toMatchObject({ skipped: true, definitions: 8 });
		await files.delete(KEY);
		expect((await run()).skipped).toBe(false);
		expect(await changesIn()).toBe(whole);
		await files.put(KEY, whole!.slice(1));
		expect((await run()).skipped).toBe(false);
		expect(await changesIn()).toBe(whole);
	});

	it('go out again at the same event when the export there leaves them out', async () => {
		await changeAll();
		await run();
		const whole = await changesIn();
		const { definitions, ...head } = await headIn();
		expect(definitions).toBeDefined();
		await files.put(HEAD_KEY, JSON.stringify(head));
		await files.delete(KEY);
		expect(await run()).toMatchObject({ skipped: false, definitions: 8 });
		expect(await changesIn()).toBe(whole);
	});

	it('are taken away once the log has none', async () => {
		await files.put(KEY, 'left over\n');
		expect((await run()).removed).toEqual([KEY]);
	});

	it('stop the export before anything is written when one is not what its event says', async () => {
		const id = await change(2, { senses: [{ text: 'овгор' }] });
		await change(100_001, { senses: [{ text: 'шинэ' }] });
		const breaks: [string, RegExp][] = [
			["UPDATE definition_versions SET doc = replace(doc, 'овгор', 'хотгор')", /its text is not/],
			["UPDATE definition_versions SET writers = '[]' WHERE event = " + id, /its text is not/],
			['UPDATE definition_versions SET version = 5 WHERE event = ' + id, /made version 2 of/],
			['UPDATE definition_versions SET event = 1 WHERE event = ' + id, /event 1 made version/],
			['DELETE FROM definition_versions WHERE event = ' + id, /2 times, and 1 versions/],
			['UPDATE definition_versions SET event = NULL WHERE event = ' + id, /2 times, and 1/]
		];
		const kept = await all<{ n: number; version: number; event: number }>(
			db,
			'SELECT * FROM definition_versions'
		);
		for (const [sql, message] of breaks) {
			await exec(db, sql);
			const { bucket, log } = recorded(files);
			await expect(runExport({ DB: db, FILES: bucket }, { now }), sql).rejects.toThrow(message);
			expect(log, sql).toEqual([]);
			await exec(db, 'DELETE FROM definition_versions');
			for (const row of kept) {
				const columns = Object.keys(row);
				await exec(
					db,
					`INSERT INTO definition_versions (${columns.join()}) VALUES (${columns.map(() => '?').join()})`,
					...Object.values(row)
				);
			}
		}
		await appendEvents(db, [
			{ actor: 1, type: 'definition.edit', wordId: A, data: { n: 2, version: 3, sha256: '0' } }
		]);
		await expect(run()).rejects.toThrow(/3 times, and 2 versions/);
	});

	it('stop the export when an event has a definition’s text', async () => {
		const sha256 = '0'.repeat(64);
		await appendEvents(db, [
			{
				actor: 1,
				type: 'suggestion.open',
				wordId: A,
				suggestionId: 1,
				data: { kind: 'definition', sha256, proposal: { senses: SET[1].senses } }
			}
		]);
		await expect(run()).rejects.toThrow(/data.proposal is not for the log/);
		expect(await files.head(HEAD_KEY)).toBeNull();
	});

	it('are refused in the files too when a line is changed or missing', async () => {
		await changeAll();
		await run();
		const { files: written, head } = await readExport(files);
		const text = written.get(CHANGES_NAME)!;
		const problems = (changed: string) =>
			checkExport(new Map(written).set(CHANGES_NAME, changed), head);
		const sums = `head.json: ${CHANGES_NAME} does not match its lines, size and SHA-256`;
		expect(await problems(text.replace('овгор', 'хотгор'))).toEqual([
			`changes.jsonl:4: its text is not what event ${entries.length + 4} has the hash of`,
			sums
		]);
		expect(await problems(text.replace(/[^\n]*\n$/, ''))).toEqual([
			`changes.jsonl: has no version 2 of definition 100002, which event ${entries.length + 8} made`,
			sums
		]);
		written.delete(CHANGES_NAME);
		expect((await checkExport(written, head)).at(-1)).toBe(
			`head.json: names ${CHANGES_NAME}, which is missing`
		);
	});
});

describe('what the site makes', () => {
	const day = (n: number) => at(`2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`);
	const under = (file: string, exported: ReadonlyMap<string, string>) =>
		new Map(
			[...exported].flatMap(([k, v]) => (k.startsWith(file) ? [[k.slice(file.length), v]] : []))
		);
	const side = ({ files: exported, head }: Awaited<ReturnType<typeof readExport>>) => ({
		head,
		events: under('events/', exported),
		changes: exported.get(CHANGES_NAME) ?? null
	});
	const lines = async () =>
		(await changesIn())!
			.trimEnd()
			.split('\n')
			.map((l) => JSON.parse(l) as DefinitionVersion);
	const told = (v: DefinitionVersion) =>
		`${v.n}.${v.version} by ${v.writers.join() || 'none'}: ${v.senses[0]?.text ?? 'out'}`;
	const tables = async () => ({
		standing: await all(db, 'SELECT * FROM definitions ORDER BY word_id, n'),
		versions: await all(
			db,
			'SELECT n, version, writers, doc FROM definition_versions ORDER BY n, version'
		)
	});

	it('passes every check, goes on from what is committed, and comes back by the seed', async () => {
		await reset(db);
		const id = await entry(db, word('aγula'));
		const name = await entry(db, word('altai', { cyrillic: ['Алтай'], names: ['mountain'] }));
		const set = [
			{ ...SET[0], words: [id] },
			{ ...SET[1], words: [id] }
		];
		await putDefinitions(db, set);
		const suggested = async (wordId: number, proposal: object, version?: number) => {
			const { id: made } = await openDefinitionSuggestion(
				db,
				as(CARA),
				{ wordId, proposal, version },
				day(1)
			);
			await accept(db, as(ED), made, {}, day(2));
		};
		await suggested(id, { n: 1, senses: [{ text: 'өндөр их газар', examples: ['уул ус'] }] }, 1);
		await suggested(name, { senses: [{ text: 'баруун нуруу' }] });

		// Version 1 of one of the set has its row and no line: definitions.jsonl has it.
		await run();
		expect((await lines()).map(told)).toEqual([
			'1.2 by 5: өндөр их газар',
			'100001.1 by 5: баруун нуруу'
		]);
		expect((await lines())[1].cyrillic).toEqual(['Алтай']);
		expect(
			await all(db, 'SELECT n, version, writers FROM definition_versions WHERE event IS NULL')
		).toEqual([{ n: 1, version: 1, writers: '[]' }]);
		const committed = side(await readExport(files));

		const editor = (wordId: number, proposal: object, version?: number) =>
			changeDefinition(db, as(ED), { wordId, proposal, version, reason: 'x' }, day(6));
		await editor(name, { n: 100_001, senses: [] }, 1);
		await editor(id, { n: 1, senses: [{ text: 'овгор газар' }] }, 2);
		await editor(id, { n: 2, senses: [{ text: 'чулуун овоо' }] }, 1);
		await editor(id, { senses: [{ text: 'бас нэг' }] });
		const window = { from: '2026-12-05T00:00:00.000Z', to: '2026-12-07T00:00:00.000Z' };
		await rollback(db, as(1), { of: ED, ...window, reason: 'x' }, day(8));

		await run();
		const made = (await lines()).slice(2).map(told);
		expect(made.slice(0, 4)).toEqual([
			'100001.2 by 5: out',
			'1.3 by 5,2: овгор газар',
			'2.2 by 2: чулуун овоо',
			'100002.1 by 2: бас нэг'
		]);
		expect(made.slice(4).sort()).toEqual([
			'1.4 by 5: өндөр их газар',
			'100001.3 by 5: баруун нуруу',
			'100002.2 by 2: out',
			'2.3 by none: овоо'
		]);
		const out = await readExport(files);
		expect(await checkExport(out.files, out.head)).toEqual([]);
		expect(checkSync(committed, side(out))).toEqual([]);

		const had = await tables();
		for (const t of TABLES) await exec(db, `DELETE FROM ${t}`);
		const { statements } = await seed(
			under('words/', out.files),
			out.files.get('contributors.jsonl')!,
			set.map((d) => formatDefinition(d) + '\n').join(''),
			out.files.get(CHANGES_NAME)
		);
		await db.batch(statements.map((s) => db.prepare(s)));
		expect(await tables()).toEqual(had);
		expect((await definitionsOf(db, name))[0]).toMatchObject({ cyrillic: ['Алтай'], writers: [5] });

		// The site goes on from there: the next version follows, and the first is kept as it was.
		await exec(db, "UPDATE users SET role = 'editor', terms_at = '2026-11-01' WHERE id = 2");
		await editor(id, { n: 2, senses: [{ text: 'шороон овоо' }] }, 3);
		expect(await latestDefinition(db, 2)).toMatchObject({ version: 4, writers: [2] });
		expect(await definitionAt(db, 2, 1)).toEqual({ ...set[1], version: 1, writers: [] });
		// But its log is a new one, without the events of the versions before.
		await expect(run()).rejects.toThrow('version 4 of definition 2 does not follow version 1');
	});
});

describe('from the database to the files and back', () => {
	const standing = () =>
		all(db, 'SELECT word_id, n, doc, version, writers FROM definitions ORDER BY word_id, n');
	const versions = () =>
		all(db, 'SELECT n, version, writers, doc FROM definition_versions ORDER BY n, version');

	it('gives the same definitions under the same entries, with every version', async () => {
		await changeAll();
		await run();
		// The site leaves one under an entry rejected since; the seed does not.
		await exec(db, 'DELETE FROM definitions WHERE word_id = ?', REJECTED);
		const had = { standing: await standing(), versions: await versions() };
		await reseed(await changesIn());
		expect({ standing: await standing(), versions: await versions() }).toEqual(had);
		expect(await all(db, 'SELECT n FROM definition_versions WHERE event IS NOT NULL')).toEqual([]);

		expect((await definitionsOf(db, A)).map((d) => [d.n, d.version, d.writers])).toEqual([
			[1, 4, []],
			[2, 2, [1]],
			[100_001, 1, [1]]
		]);
		expect(await definitionAt(db, 1, 1)).toEqual({ ...SET[0], version: 1, writers: [] });
		expect((await latestDefinition(db, 3))?.senses).toEqual([]);
	});

	it('ties a changed one of the set as the set does now, and the next change with it', async () => {
		const id = await change(2, { senses: [{ text: 'овгор' }] });
		await run();
		const changes = (await changesIn())!;
		for (const t of TABLES) await exec(db, `DELETE FROM ${t}`);
		const retied = DEFINITIONS.replace(`"words":[${A}]`, `"words":[${B}]`);
		const { statements } = await seed(words, contributors, retied, changes);
		await db.batch(statements.map((s) => db.prepare(s)));
		expect((await definitionsOf(db, A)).map((d) => d.n)).toEqual([1]);
		expect((await definitionsOf(db, B)).map((d) => [d.n, d.version])).toEqual([
			[1, 1],
			[2, 2],
			[3, 1]
		]);
		expect((await latestDefinition(db, 2))?.words).toEqual([B]);
		expect(id).toBeGreaterThan(0);
	});

	it('refuses changes that fail their checks, or are of one the set does not have', async () => {
		await change(2, { senses: [{ text: 'овгор' }] });
		await run();
		const changes = (await changesIn())!;
		await expect(
			seed(words, contributors, DEFINITIONS, changes.replace('NC-SA-3.0', '4.0'))
		).rejects.toThrow(/the changes do not pass their checks/);
		await expect(seed(words, contributors, undefined, changes)).rejects.toThrow(
			'definition 2 is changed, and not in the set'
		);
	});
});
