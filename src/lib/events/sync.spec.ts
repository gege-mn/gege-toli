import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkSync, type SyncSide } from './sync.ts';

const hex = (n: number) => n.toString(16).padStart(64, '0');
const line = (id: number, hash = hex(id)) =>
	`{"id":${id},"at":"2026-11-27T00:00:00.000Z","actor":1,"type":"word.import","data":{},"prev":"${hex(id - 1)}","hash":"${hash}"}`;
const file = (...lines: string[]) => lines.join('\n') + '\n';
const head = (event: number, hash = hex(event)) => JSON.stringify({ event, hash });

const FIRST = '0000001.jsonl';
const SECOND = '0050001.jsonl';
const THIRD = '0100001.jsonl';

// The ends of a full file and of the one that goes on after it.
const full = file(line(49_999), line(50_000));
const open = file(line(50_001), line(50_002));
const committed: SyncSide = {
	head: head(50_002),
	events: new Map([
		[FIRST, full],
		[SECOND, open]
	]),
	changes: null
};
const site = (events: [string, string][], at = 100_001): SyncSide => ({
	head: head(at),
	events: new Map(events),
	changes: null
});
const longer = open + file(line(50_003), line(100_000));
const next = file(line(100_001));

describe('checkSync', () => {
	it('lets an export that only adds to the log replace the committed copy', () => {
		const grown = site([
			[FIRST, full],
			[SECOND, longer],
			[THIRD, next]
		]);
		expect(checkSync(committed, grown)).toEqual([]);
		expect(checkSync(committed, { ...committed })).toEqual([]);
	});

	it('takes the first export when nothing is committed yet', () => {
		const first = site([[FIRST, full]], 50_000);
		const none = { events: new Map<string, string>(), changes: null };
		expect(checkSync({ head: null, ...none }, first)).toEqual([]);
		expect(checkSync({ head: head(0), ...none }, first)).toEqual([]);
	});

	it('lets the changes to the definitions begin and go on, and refuses them rewritten or gone', () => {
		const grown = site([
			[FIRST, full],
			[SECOND, longer],
			[THIRD, next]
		]);
		const changes = file('{"event":50001}');
		const ours = { ...committed, changes };
		const theirs = (text: string | null) => checkSync(ours, { ...grown, changes: text });
		expect(checkSync(committed, { ...grown, changes })).toEqual([]);
		expect(theirs(changes)).toEqual([]);
		expect(theirs(changes + file('{"event":50003}'))).toEqual([]);
		expect(theirs(null)).toEqual(["changes.jsonl is gone from the site's export"]);
		for (const text of ['', file('{"event":50001,"n":7}'), file('{"event":50003}') + changes])
			expect(theirs(text)).toEqual(['changes.jsonl does not continue the committed file']);
	});

	it('refuses a head behind the committed one', () => {
		const behind = site(
			[
				[FIRST, full],
				[SECOND, file(line(50_001))]
			],
			50_001
		);
		expect(checkSync(committed, behind)).toEqual([
			'the site is at event 50001, behind the committed event 50002',
			`the committed head, event 50002, is not in the site's ${SECOND}`,
			`${SECOND} does not continue the committed file`
		]);
	});

	it('refuses an export whose committed head was rewritten, even ahead of it', () => {
		const rewritten = longer.replace(`"hash":"${hex(50_002)}"`, `"hash":"${hex(99)}"`);
		const out = checkSync(
			committed,
			site(
				[
					[FIRST, full],
					[SECOND, rewritten]
				],
				100_000
			)
		);
		expect(out).toEqual([
			"event 50002 has another hash on the site than the committed head's",
			'event 50002 is written differently on the site',
			`${SECOND} does not continue the committed file`
		]);
	});

	it('refuses a changed byte in a full file, and a file gone', () => {
		const changed = site([
			[FIRST, full.replace('"actor":1', '"actor":2')],
			[SECOND, longer],
			[THIRD, next]
		]);
		expect(checkSync(committed, changed)).toEqual([`${FIRST}, a file before the head's, changed`]);
		const added = site([
			[FIRST, full + file(line(50_000))],
			[SECOND, longer],
			[THIRD, next]
		]);
		expect(checkSync(committed, added)).toEqual([`${FIRST}, a file before the head's, changed`]);
		const gone = site([
			[SECOND, longer],
			[THIRD, next]
		]);
		expect(checkSync(committed, gone)).toEqual([`${FIRST} is gone from the site's export`]);
	});

	it('continues a committed log that ends with a full file in the next one', () => {
		const whole: SyncSide = { head: head(50_000), events: new Map([[FIRST, full]]), changes: null };
		expect(checkSync(whole, committed)).toEqual([]);
		const changed = { ...committed, events: new Map(committed.events).set(FIRST, open) };
		expect(checkSync(whole, changed)).toEqual([
			`the committed head, event 50000, is not in the site's ${FIRST}`,
			`${FIRST} does not continue the committed file`
		]);
	});

	it('refuses the head event written differently, or moved to another file', () => {
		const respaced = open.replace(`{"id":50002,"at"`, `{"id":50002, "at"`);
		const other = open.replace(line(50_002), line(50_002).replace('"actor":1', '"actor":3'));
		for (const text of [respaced, other]) {
			const written = site(
				[
					[FIRST, full],
					[SECOND, text]
				],
				50_002
			);
			expect(checkSync(committed, written)).toEqual([
				'event 50002 is written differently on the site',
				`${SECOND} does not continue the committed file`
			]);
		}
		const moved = site([
			[FIRST, full],
			[SECOND, file(line(50_001))],
			[THIRD, file(line(50_002)) + next]
		]);
		expect(checkSync(committed, moved)).toContain(
			`the committed head, event 50002, is not in the site's ${SECOND}`
		);
	});

	it('refuses a committed copy that does not hold its own head', () => {
		const short = { ...committed, events: new Map([[FIRST, full]]) };
		expect(checkSync(short, committed)).toEqual([
			`the committed head, event 50002, is not in the committed ${SECOND}`
		]);
		const past = { ...committed, events: new Map(committed.events).set(THIRD, next) };
		expect(checkSync(past, past)).toEqual([`${THIRD} is after the committed head's file`]);
	});

	it('refuses a head that is not one', () => {
		const none = { events: new Map<string, string>(), changes: null };
		expect(checkSync(committed, { head: '{"event":"x"}', ...none })).toEqual([
			"the site's head.json is not a head"
		]);
		expect(checkSync(committed, { head: null, ...none })).toEqual([
			"the site's export has no head.json"
		]);
	});
});

describe('scripts/check-sync.ts', () => {
	const script = join(import.meta.dirname, '../../../scripts/check-sync.ts');
	function run(committed: SyncSide, incoming: SyncSide) {
		const root = mkdtempSync(join(tmpdir(), 'check-sync-'));
		const write = (dir: string, side: SyncSide, head: string) => {
			mkdirSync(join(dir, 'data/events'), { recursive: true });
			mkdirSync(join(dir, 'definitions'));
			if (side.head !== null) writeFileSync(join(dir, head), side.head);
			for (const [f, text] of side.events) writeFileSync(join(dir, 'data/events', f), text);
			if (side.changes !== null)
				writeFileSync(join(dir, 'definitions/changes.jsonl'), side.changes);
		};
		write(join(root, 'repository'), committed, 'data/head.json');
		write(join(root, 'export'), incoming, 'head.json');
		try {
			const args = [script, join(root, 'repository'), join(root, 'export')];
			const out = spawnSync(process.execPath, args, { encoding: 'utf8' });
			return { status: out.status, said: out.stdout + out.stderr };
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	}

	it('passes an export that continues the log, and fails one that does not, saying why', () => {
		const grown = site([
			[FIRST, full],
			[SECOND, longer],
			[THIRD, next]
		]);
		expect(run(committed, grown).status).toBe(0);
		const short = run(committed, site([[FIRST, full]], 50_000));
		expect(short.status).toBe(1);
		expect(short.said).toContain(
			'::error::the site is at event 50000, behind the committed event 50002'
		);
		const changes = file('{"event":50001}');
		expect(run({ ...committed, changes }, { ...grown, changes }).status).toBe(0);
		expect(run({ ...committed, changes }, grown).said).toContain(
			"::error::changes.jsonl is gone from the site's export"
		);
	});
});
