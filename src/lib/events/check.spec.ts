import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { chain, type Draft } from '../server/export/chain.test-helper';
import { renderEvents } from '../server/export/events';
import { checkEventFiles } from './check';

const refs = { contributors: new Set([1, 2]), words: new Set([10, 11]) };
const doc = (id: number) => ({ doc: { id, bichig: toScript('aγula-yin') } });

const drafts: Draft[] = [
	{ type: 'word.import', word_id: 10, data: doc(10), at: '2026-11-27T00:00:00.000Z' },
	{ type: 'word.import', word_id: 11, data: doc(11), at: '2026-11-27T00:00:00.000Z' },
	{
		type: 'suggestion.open',
		actor: 2,
		suggestion_id: 1,
		at: '2026-11-30T23:59:59.999Z',
		data: { kind: 'new', proposal: {} }
	},
	{
		type: 'suggestion.reject',
		suggestion_id: 1,
		at: '2026-12-01T00:00:00.000Z',
		data: { code: 'duplicate' },
		reason: 'Already "there",\nsee 10'
	},
	{
		type: 'role.change',
		subject: 2,
		at: '2027-01-02T10:00:00.000Z',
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
	it('accepts a chain that runs across months', async () => {
		const map = await files();
		expect([...map.keys()]).toEqual(['2026-11.jsonl', '2026-12.jsonl', '2027-01.jsonl']);
		const result = await checkEventFiles(map, refs);
		expect(result.problems).toEqual([]);
		expect(result.count).toBe(5);
		expect(result.last?.id).toBe(5);
	});

	it('accepts no events at all', async () => {
		expect(await checkEventFiles(new Map(), refs)).toEqual({ problems: [], count: 0, last: null });
	});

	it('finds a changed field by its hash', async () => {
		const map = edit(await files(), '2026-12.jsonl', (l) => l.replace('duplicate', 'spam'));
		expect((await checkEventFiles(map, refs)).problems).toEqual([
			'events/2026-12.jsonl:1: hash of event 4 is wrong'
		]);
	});

	it('finds a missing month as a broken chain', async () => {
		const map = await files();
		map.delete('2026-12.jsonl');
		expect((await checkEventFiles(map, refs)).problems).toEqual([
			'events/2027-01.jsonl:1: prev is not the hash of event 3'
		]);
	});

	it('finds a dropped first event', async () => {
		const map = edit(await files(), '2026-11.jsonl', (l, i) => (i === 0 ? '' : l));
		const text = (map.get('2026-11.jsonl') ?? '').replace(/^\n/, '');
		map.set('2026-11.jsonl', text);
		expect((await checkEventFiles(map, refs)).problems).toEqual([
			'events/2026-11.jsonl:1: the first event must have prev 0…0'
		]);
	});

	it('wants the events of a month in that month’s file', async () => {
		const map = await files();
		map.set('2026-11.jsonl', (map.get('2026-11.jsonl') ?? '') + (map.get('2026-12.jsonl') ?? ''));
		map.delete('2026-12.jsonl');
		expect((await checkEventFiles(map, refs)).problems).toEqual([
			'events/2026-11.jsonl:4: belongs in events/2026-12.jsonl'
		]);
	});

	it('wants the canonical form, invisibles escaped', async () => {
		const map = await files();
		const raw = edit(new Map(map), '2026-11.jsonl', (l) => JSON.stringify(JSON.parse(l)));
		expect((await checkEventFiles(raw, refs)).problems).toContain(
			'events/2026-11.jsonl: raw invisible character; write \\uXXXX'
		);
		const spaced = edit(new Map(map), '2027-01.jsonl', (l) =>
			JSON.stringify(JSON.parse(l), null, 1).replaceAll('\n', '')
		);
		expect((await checkEventFiles(spaced, refs)).problems).toEqual([
			'events/2027-01.jsonl:1: not in canonical form'
		]);
		const reordered = edit(new Map(map), '2027-01.jsonl', (l) => {
			const { id, ...rest } = JSON.parse(l) as { id: number };
			return JSON.stringify({ ...rest, id });
		});
		expect((await checkEventFiles(reordered, refs)).problems[0]).toMatch(/fields out of order/);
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
		expect((await checkEventFiles(bad, refs)).problems).toEqual([
			'events/2026-11.jsonl:1: word 99 is not in data/words',
			'events/2026-11.jsonl:2: word.edit whose data.doc is not word 10',
			'events/2026-11.jsonl:3: actor 3 is not in contributors.jsonl',
			'events/2026-11.jsonl:3: role.change without subject',
			'events/2026-11.jsonl:4: unknown type word.delete'
		]);
	});

	it('wants ids to rise and files to end in one newline', async () => {
		const rows = await chain([{}, { id: 1 }]);
		const map = renderEvents(rows);
		map.set('2026-11.jsonl', (map.get('2026-11.jsonl') ?? '') + '\n');
		map.set('2026-13.jsonl', '');
		expect((await checkEventFiles(map, refs)).problems).toEqual([
			'events/2026-11.jsonl: must end in one newline',
			'events/2026-11.jsonl:2: id 1 does not follow 1',
			'events/2026-11.jsonl:3: not JSON',
			'events/2026-13.jsonl: not a <YYYY-MM>.jsonl file',
			'events/2026-13.jsonl: must end in one newline',
			'events/2026-13.jsonl:1: not JSON'
		]);
	});
});
