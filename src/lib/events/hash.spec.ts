import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { eventHash, GENESIS, hashInput, type HashedEvent } from './hash';

// The seed's first event: data/words/a.jsonl line 1, imported by contributor 1.
const first: HashedEvent = {
	prevHash: GENESIS,
	id: 1,
	at: '2026-11-27T00:00:00.000Z',
	actor: 1,
	type: 'word.import',
	wordId: 1,
	data: '{"doc":{"id":1,"lang":"mn","bichig":"ᠠ","roman":"a","cyrillic":["а","аа"],"kind":"stem","status":"unreviewed"}}'
};

describe('eventHash', () => {
	it('matches vectors computed outside this code', async () => {
		expect(await eventHash(first)).toBe(
			'06bb4b74ec577f80771042832a2108b6e98036d1cda573c75ed6a8e3dd8dcbf6'
		);
		expect(
			await eventHash({
				prevHash: 'x',
				id: 1,
				at: 't',
				actor: 2,
				type: 'role.change',
				subject: 3,
				data: '{"from":"contributor","to":"reviewer"}',
				reason: 'байна'
			})
		).toBe('2def8f77beb369a1a98ceadab2fad5de8ecb16937803896f91e3aba8ad62f2cd');
	});

	it('joins ten fields with newlines, absent ones empty', () => {
		expect(hashInput({ ...first, wordId: null, reason: undefined }).split('\n')).toEqual([
			GENESIS,
			'1',
			'2026-11-27T00:00:00.000Z',
			'1',
			'word.import',
			'',
			'',
			'',
			first.data,
			''
		]);
	});

	it('is SHA-256 of the UTF-8 input, and the same every time', async () => {
		const e = { ...first, reason: 'ᠮᠣᠩᠭᠣᠯ' };
		const expected = createHash('sha256').update(hashInput(e), 'utf8').digest('hex');
		expect(await eventHash(e)).toBe(expected);
		expect(await eventHash({ ...e })).toBe(expected);
	});

	it('changes with any field', async () => {
		const base = await eventHash(first);
		const variants: Partial<HashedEvent>[] = [
			{ prevHash: '1'.repeat(64) },
			{ id: 2 },
			{ at: '2026-11-27T00:00:00.001Z' },
			{ actor: 2 },
			{ type: 'word.edit' },
			{ wordId: 2 },
			{ suggestionId: 1 },
			{ subject: 1 },
			{ data: '{}' },
			{ reason: 'x' }
		];
		const hashes = await Promise.all(variants.map((v) => eventHash({ ...first, ...v })));
		expect(new Set([base, ...hashes]).size).toBe(variants.length + 1);
	});
});
