import { toScript } from '@gege-mn/mongol-bichig';
import { describe, expect, it } from 'vitest';
import { checkEventFiles } from '../../events/check';
import { eventHash } from '../../events/hash';
import { hashFields, type LogEvent } from '../../events/event';
import { chain } from './chain.test-helper';
import { publicEvent, renderEvents } from './events';

describe('renderEvents', () => {
	it('writes each row under its public names, absent ones left out', async () => {
		const [row] = await chain([
			{
				type: 'suggestion.open',
				actor: 2,
				word_id: 7,
				suggestion_id: 3,
				data: { kind: 'edit', proposal: { roman: 'aγula' } }
			}
		]);
		const text = renderEvents([row]).get('2026-11.jsonl');
		expect(text).toBe(
			`{"id":1,"at":"${row.at}","actor":2,"type":"suggestion.open","word":7,"suggestion":3,` +
				`"data":{"kind":"edit","proposal":{"roman":"aγula"}},"prev":"${'0'.repeat(64)}","hash":"${row.hash}"}\n`
		);
	});

	it('escapes invisibles, and the hash still checks from the file', async () => {
		const bichig = toScript('aγula-yin');
		const rows = await chain([
			{ type: 'word.import', word_id: 1, data: { doc: { id: 1, bichig } }, reason: `see ${bichig}` }
		]);
		const text = renderEvents(rows).get('2026-11.jsonl') ?? '';
		expect(text).toContain('\\u180E');
		expect(text).not.toContain('\u180E');
		const parsed = JSON.parse(text) as LogEvent;
		expect(await eventHash(hashFields(parsed))).toBe(rows[0].hash);
		expect(
			(await checkEventFiles(renderEvents(rows), { contributors: new Set([1]) })).problems
		).toEqual([]);
	});

	it('splits by the UTC month of each event, in id order', async () => {
		const rows = await chain([
			{ at: '2026-11-30T23:59:59.999Z' },
			{ at: '2026-12-01T00:00:00.000Z' },
			{ at: '2026-12-31T12:00:00.000Z' },
			{ at: '2027-01-01T00:00:00.000Z' }
		]);
		const files = renderEvents(rows);
		expect([...files].map(([name, text]) => [name, text.split('\n').length - 1])).toEqual([
			['2026-11.jsonl', 1],
			['2026-12.jsonl', 2],
			['2027-01.jsonl', 1]
		]);
	});

	it('refuses data it could not write back as the hashed text', async () => {
		const [row] = await chain([{}]);
		expect(() => publicEvent({ ...row, data: '{ "a": 1 }' })).toThrow(/JSON.stringify form/);
		expect(() => publicEvent({ ...row, data: '[1]' })).toThrow(/not a JSON object/);
		expect(publicEvent({ ...row, reason: '' }).reason).toBe('');
	});
});
