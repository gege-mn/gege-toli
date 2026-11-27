import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { GENESIS, eventHash, hashInput, sha256Hex } from './hash';

const first = {
	prev_hash: GENESIS,
	id: 1,
	at: '2026-11-27T00:00:00.000Z',
	actor: 1,
	type: 'word.import',
	word_id: 3230,
	suggestion_id: null,
	subject: null,
	data: '{"doc":{"id":3230}}',
	reason: null
};

describe('event hash', () => {
	it('joins the fields in the contract order, absent ones as empty strings', () => {
		expect(hashInput(first)).toBe(
			`${'0'.repeat(64)}\n1\n2026-11-27T00:00:00.000Z\n1\nword.import\n3230\n\n\n{"doc":{"id":3230}}\n`
		);
		const bare = { prev_hash: first.prev_hash, id: 1, at: first.at, actor: 1, type: first.type };
		expect(hashInput({ ...bare, word_id: 3230, data: first.data })).toBe(hashInput(first));
	});

	it('is the lowercase hex SHA-256 of that text in UTF-8', async () => {
		const withScript = { ...first, data: JSON.stringify({ doc: { bichig: 'ᠡᠢᠮᠦ' } }), reason: 'ü' };
		const expected = createHash('sha256').update(hashInput(withScript), 'utf8').digest('hex');
		expect(await eventHash(withScript)).toBe(expected);
		expect(expected).toMatch(/^[0-9a-f]{64}$/);
	});

	it('changes with any field', async () => {
		const base = await eventHash(first);
		expect(await eventHash({ ...first, reason: 'x' })).not.toBe(base);
		expect(await eventHash({ ...first, subject: 2 })).not.toBe(base);
		expect(await eventHash({ ...first, prev_hash: 'f'.repeat(64) })).not.toBe(base);
	});

	it('hashes bytes as well as text', async () => {
		expect(await sha256Hex(new Uint8Array())).toBe(
			'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
		);
		expect(await sha256Hex('abc')).toBe(
			'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
		);
	});
});
