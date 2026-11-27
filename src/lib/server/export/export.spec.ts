import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkContributors } from '../../contributors';
import { checkEventFiles } from '../../events/check';
import { checkWordFiles, type Word } from '../../words';
import { chain } from './chain.test-helper';
import { renderEvents } from './events';
import { buildHead, checkHead, renderHead } from './head';
import { renderShards } from './shards';

const data = join(import.meta.dirname, '../../../../data');
const words = readdirSync(join(data, 'words'))
	.sort()
	.flatMap((f) =>
		readFileSync(join(data, 'words', f), 'utf8')
			.replace(/\n$/, '')
			.split('\n')
			.map((line) => JSON.parse(line) as Word)
	);
const contributors = readFileSync(join(data, 'contributors.jsonl'), 'utf8');

describe('a whole export', () => {
	it('of the seed passes every repository check', { timeout: 30_000 }, async () => {
		const at = '2026-11-27T00:00:00.000Z';
		const rows = await chain(
			words.map((doc) => ({ type: 'word.import', word_id: doc.id, at, data: { doc } }))
		);
		const shards = renderShards(words);
		const events = renderEvents(rows);
		const { problems, ids } = checkContributors(contributors);
		expect(problems).toEqual([]);
		expect(checkWordFiles(shards, ids)).toEqual([]);

		const log = await checkEventFiles(events, {
			contributors: ids,
			words: new Set(words.map((w) => w.id))
		});
		expect(log.problems).toEqual([]);
		expect(log.count).toBe(words.length);

		const files = new Map<string, string>([['contributors.jsonl', contributors]]);
		for (const [f, text] of shards) files.set(`words/${f}`, text);
		for (const [f, text] of events) files.set(`events/${f}`, text);
		const counts = { words: words.length, contributors: ids.size, events: rows.length };
		const head = renderHead(
			await buildHead({ last: log.last, exported: '2026-11-28T03:00:00.000Z', ...counts, files })
		);
		expect(await checkHead(head, files, counts, log.last)).toEqual([]);
	});
});
