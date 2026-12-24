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
		const text = renderEvents([row]).get('0000001.jsonl');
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
		const text = renderEvents(rows).get('0000001.jsonl') ?? '';
		expect(text).toContain('\\u180E');
		expect(text).not.toContain('\u180E');
		const parsed = JSON.parse(text) as LogEvent;
		expect(await eventHash(hashFields(parsed))).toBe(rows[0].hash);
		expect(checkEventFiles(renderEvents(rows), { contributors: new Set([1]) }).problems).toEqual(
			[]
		);
	});

	it('puts fifty thousand events in a file, named for the first of them', async () => {
		const rows = await chain([{}, { id: 50_000 }, {}, { id: 100_000 }, {}, { id: 1_234_567 }]);
		const files = renderEvents(rows);
		expect([...files].map(([name, text]) => [name, text.split('\n').length - 1])).toEqual([
			['0000001.jsonl', 2],
			['0050001.jsonl', 2],
			['0100001.jsonl', 1],
			['1200001.jsonl', 1]
		]);
	});

	it('refuses data it could not write back as the hashed text', async () => {
		const [row] = await chain([{}]);
		expect(() => publicEvent({ ...row, data: '{ "a": 1 }' })).toThrow(/JSON.stringify form/);
		expect(() => publicEvent({ ...row, data: '[1]' })).toThrow(/not a JSON object/);
		expect(publicEvent({ ...row, reason: '' }).reason).toBe('');
	});
});
