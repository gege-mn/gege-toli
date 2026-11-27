import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkSync, type SyncSide } from './sync.ts';

const hex = (n: number) => n.toString(16).padStart(64, '0');
const line = (id: number, at: string, hash = hex(id)) =>
	`{"id":${id},"at":"${at}","actor":1,"type":"word.import","data":{},"prev":"${hex(id - 1)}","hash":"${hash}"}`;
const file = (...lines: string[]) => lines.join('\n') + '\n';
const head = (event: number, hash = hex(event)) => JSON.stringify({ event, hash });

const OCT = file(line(1, '2026-10-01T00:00:00.000Z'), line(2, '2026-10-30T00:00:00.000Z'));
const NOV = file(line(3, '2026-11-02T00:00:00.000Z'), line(4, '2026-11-20T00:00:00.000Z'));
const committed: SyncSide = {
	head: head(4),
	events: new Map([
		['2026-10.jsonl', OCT],
		['2026-11.jsonl', NOV]
	])
};
const site = (events: [string, string][], at = 6): SyncSide => ({
	head: head(at),
	events: new Map(events)
});
const NOV_MORE = NOV + file(line(5, '2026-11-25T00:00:00.000Z'));
const DEC = file(line(6, '2026-12-01T00:00:00.000Z'));

describe('checkSync', () => {
	it('lets an export that only adds to the log replace the committed copy', () => {
		const grown = site([
			['2026-10.jsonl', OCT],
			['2026-11.jsonl', NOV_MORE],
			['2026-12.jsonl', DEC]
		]);
		expect(checkSync(committed, grown)).toEqual([]);
		expect(checkSync(committed, { ...committed })).toEqual([]);
	});

	it('takes the first export when nothing is committed yet', () => {
		const first = site([['2026-12.jsonl', DEC]]);
		expect(checkSync({ head: null, events: new Map() }, first)).toEqual([]);
		expect(checkSync({ head: head(0), events: new Map() }, first)).toEqual([]);
	});

	it('refuses a head behind the committed one', () => {
		const behind = site(
			[
				['2026-10.jsonl', OCT],
				['2026-11.jsonl', file(line(3, '2026-11-02T00:00:00.000Z'))]
			],
			3
		);
		expect(checkSync(committed, behind)).toEqual([
			'the site is at event 3, behind the committed event 4',
			"the committed head, event 4, is not in the site's event files",
			'2026-11.jsonl does not continue the committed file'
		]);
	});

	it('refuses an export whose committed head was rewritten, even ahead of it', () => {
		const rewritten = NOV.replace(hex(4), hex(99));
		const out = checkSync(
			committed,
			site([
				['2026-10.jsonl', OCT],
				['2026-11.jsonl', rewritten + file(line(5, '2026-11-25T00:00:00.000Z'))]
			])
		);
		expect(out).toContain("event 4 has another hash on the site than the committed head's");
		expect(out).toContain('2026-11.jsonl does not continue the committed file');
	});

	it('refuses a changed byte in an earlier month, and a month gone', () => {
		const changed = site([
			['2026-10.jsonl', OCT.replace('"actor":1', '"actor":2')],
			['2026-11.jsonl', NOV_MORE]
		]);
		expect(checkSync(committed, changed)).toEqual([
			"2026-10.jsonl, a month before the head's, changed"
		]);
		const gone = site([['2026-11.jsonl', NOV_MORE]]);
		expect(checkSync(committed, gone)).toEqual(["2026-10.jsonl is gone from the site's export"]);
	});

	it('refuses the head event written differently, or moved to another month', () => {
		const respaced = NOV.replace(`{"id":4,"at"`, `{"id":4, "at"`);
		expect(
			checkSync(
				committed,
				site(
					[
						['2026-10.jsonl', OCT],
						['2026-11.jsonl', respaced]
					],
					4
				)
			)
		).toContain('event 4 is written differently on the site');
		const reordered = file(
			line(3, '2026-11-02T00:00:00.000Z'),
			line(4, '2026-11-20T00:00:00.000Z', hex(4)).replace('"actor":1', '"actor":3')
		);
		expect(
			checkSync(
				committed,
				site(
					[
						['2026-10.jsonl', OCT],
						['2026-11.jsonl', reordered]
					],
					4
				)
			)
		).toEqual([
			'event 4 is written differently on the site',
			'2026-11.jsonl does not continue the committed file'
		]);
		const moved = site([
			['2026-10.jsonl', OCT],
			['2026-11.jsonl', file(line(3, '2026-11-02T00:00:00.000Z'))],
			['2026-12.jsonl', file(line(4, '2026-11-20T00:00:00.000Z')) + DEC]
		]);
		expect(checkSync(committed, moved)).toContain(
			'event 4 moved from 2026-11.jsonl to 2026-12.jsonl'
		);
	});

	it('refuses a head that is not one', () => {
		expect(checkSync(committed, { head: '{"event":"x"}', events: new Map() })).toEqual([
			"the site's head.json is not a head"
		]);
		expect(checkSync(committed, { head: null, events: new Map() })).toEqual([
			"the site's export has no head.json"
		]);
	});
});

describe('scripts/check-sync.ts', () => {
	const script = join(import.meta.dirname, '../../../scripts/check-sync.ts');
	function run(committed: SyncSide, incoming: SyncSide) {
		const root = mkdtempSync(join(tmpdir(), 'check-sync-'));
		const write = (dir: string, side: SyncSide) => {
			mkdirSync(join(dir, 'events'), { recursive: true });
			if (side.head !== null) writeFileSync(join(dir, 'head.json'), side.head);
			for (const [f, text] of side.events) writeFileSync(join(dir, 'events', f), text);
		};
		write(join(root, 'data'), committed);
		write(join(root, 'export', 'data'), { head: null, events: incoming.events });
		if (incoming.head !== null) writeFileSync(join(root, 'export', 'head.json'), incoming.head);
		try {
			const out = spawnSync(process.execPath, [script, join(root, 'data'), join(root, 'export')], {
				encoding: 'utf8'
			});
			return { status: out.status, said: out.stdout + out.stderr };
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	}

	it('passes an export that continues the log, and fails one that does not, saying why', () => {
		const grown = site([
			['2026-10.jsonl', OCT],
			['2026-11.jsonl', NOV_MORE],
			['2026-12.jsonl', DEC]
		]);
		expect(run(committed, grown).status).toBe(0);
		const short = run(committed, site([['2026-10.jsonl', OCT]], 2));
		expect(short.status).toBe(1);
		expect(short.said).toContain('::error::the site is at event 2, behind the committed event 4');
	});
});
