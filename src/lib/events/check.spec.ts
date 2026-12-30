import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { chain, type Draft } from '../server/export/chain.test-helper';
import { renderEvents } from '../server/export/events';
import { checkEventFiles } from './check';

const refs = { contributors: new Set([1, 2]), words: new Set([10, 11]) };
const doc = (id: number) => ({ doc: { id, bichig: toScript('aγula-yin') } });

const FIRST = '0000001.jsonl';
const SECOND = '0050001.jsonl';
const THIRD = '0100001.jsonl';

const drafts: Draft[] = [
	{ type: 'word.import', word_id: 10, data: doc(10) },
	{ type: 'word.import', word_id: 11, data: doc(11) },
	{
		id: 50_000,
		type: 'suggestion.open',
		actor: 2,
		suggestion_id: 1,
		data: { kind: 'new', proposal: {} }
	},
	{
		type: 'suggestion.reject',
		suggestion_id: 1,
		data: { code: 'duplicate' },
		reason: 'Already "there",\nsee 10'
	},
	{
		id: 100_001,
		type: 'role.change',
		subject: 2,
		data: { from: 'contributor', to: 'reviewer' }
	}
];

const files = async () => renderEvents(await chain(drafts));
const edit = (map: Map<string, string>, file: string, fn: (line: string, i: number) => string) => {
	const text = map.get(file) ?? '';
	map.set(file, text.replace(/\n$/, '').split('\n').map(fn).join('\n') + '\n');
	return map;
};

describe('checkEventFiles', () => {
	it('accepts a chain that runs across files', async () => {
		const map = await files();
		expect([...map.keys()]).toEqual([FIRST, SECOND, THIRD]);
		const result = checkEventFiles(map, refs);
		expect(result.problems).toEqual([]);
		expect(result.count).toBe(5);
		expect(result.last?.id).toBe(100_001);
	});

	it('accepts no events at all', () => {
		expect(checkEventFiles(new Map(), refs)).toEqual({
			problems: [],
			count: 0,
			last: null,
			definitions: []
		});
	});

	it('finds a changed field by its hash', async () => {
		const map = edit(await files(), SECOND, (l) => l.replace('duplicate', 'spam'));
		expect(checkEventFiles(map, refs).problems).toEqual([
			`events/${SECOND}:1: hash of event 50001 is wrong`
		]);
	});

	it('finds a missing file as a broken chain', async () => {
		const map = await files();
		map.delete(SECOND);
		expect(checkEventFiles(map, refs).problems).toEqual([
			`events/${THIRD}:1: prev is not the hash of event 50000`
		]);
	});

	it('finds a dropped first event', async () => {
		const map = edit(await files(), FIRST, (l, i) => (i === 0 ? '' : l));
		map.set(FIRST, (map.get(FIRST) ?? '').replace(/^\n/, ''));
		expect(checkEventFiles(map, refs).problems).toEqual([
			`events/${FIRST}:1: the first event must have prev 0…0`
		]);
	});

	it('wants each event in the file of its number', async () => {
		const map = await files();
		map.set(FIRST, (map.get(FIRST) ?? '') + (map.get(SECOND) ?? ''));
		map.delete(SECOND);
		expect(checkEventFiles(map, refs).problems).toEqual([
			`events/${FIRST}:4: belongs in events/${SECOND}`
		]);
	});

	it('wants the canonical form, invisibles escaped', async () => {
		const map = await files();
		const raw = edit(new Map(map), FIRST, (l) => JSON.stringify(JSON.parse(l)));
		expect(checkEventFiles(raw, refs).problems).toContain(
			`events/${FIRST}: raw invisible character; write \\uXXXX`
		);
		const spaced = edit(new Map(map), THIRD, (l) =>
			JSON.stringify(JSON.parse(l), null, 1).replaceAll('\n', '')
		);
		expect(checkEventFiles(spaced, refs).problems).toEqual([
			`events/${THIRD}:1: not in canonical form`
		]);
		const reordered = edit(new Map(map), THIRD, (l) => {
			const { id, ...rest } = JSON.parse(l) as { id: number };
			return JSON.stringify({ ...rest, id });
		});
		expect(checkEventFiles(reordered, refs).problems[0]).toMatch(/fields out of order/);
	});

	it('checks references and types', async () => {
		const bad = renderEvents(
			await chain([
				{ type: 'word.edit', word_id: 99, data: doc(99) },
				{ type: 'word.edit', word_id: 10, data: doc(11) },
				{ type: 'role.change', actor: 3, data: {} },
				{ type: 'word.delete', data: {} }
			])
		);
		expect(checkEventFiles(bad, refs).problems).toEqual([
			`events/${FIRST}:1: word 99 is not in data/words`,
			`events/${FIRST}:2: word.edit whose data.doc is not word 10`,
			`events/${FIRST}:3: actor 3 is not in contributors.jsonl`,
			`events/${FIRST}:3: role.change without subject`,
			`events/${FIRST}:4: unknown type word.delete`
		]);
	});

	it('wants ids to rise and files to end in one newline', async () => {
		const rows = await chain([{}, { id: 1 }]);
		const map = renderEvents(rows);
		map.set(FIRST, (map.get(FIRST) ?? '') + '\n');
		expect(checkEventFiles(map, refs).problems).toEqual([
			`events/${FIRST}: must end in one newline`,
			`events/${FIRST}:2: id 1 does not follow 1`,
			`events/${FIRST}:3: not JSON`
		]);
	});

	it('wants a file named for its first event', async () => {
		const text = (await files()).get(FIRST) ?? '';
		for (const name of ['0000002.jsonl', '1.jsonl', '0000000.jsonl', '2026-11.jsonl', 'a.jsonl']) {
			const { problems } = checkEventFiles(new Map([[name, text]]), refs);
			expect(problems[0]).toBe(`events/${name}: not named for the first of 50000 events`);
		}
	});
});
