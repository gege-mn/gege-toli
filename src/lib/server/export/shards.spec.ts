import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkWordFiles, type Word } from '../../words';
import { renderShards, renderWordsJsonl, wordLine } from './shards';

const dir = join(import.meta.dirname, '../../../../data/words');
const files = new Map(
	readdirSync(dir)
		.sort()
		.map((f) => [f, readFileSync(join(dir, f), 'utf8')] as const)
);
const words = [...files.values()].flatMap((text) =>
	text
		.replace(/\n$/, '')
		.split('\n')
		.map((line) => JSON.parse(line) as Word)
);

function shuffle<T>(list: T[]) {
	let seed = 7;
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		seed = (seed * 1103515245 + 12345) % 2 ** 31;
		const j = seed % (i + 1);
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

describe('renderShards', () => {
	it("renders the repository's data/words back byte for byte, from any order", () => {
		const out = renderShards(shuffle(words));
		expect([...out.keys()]).toEqual([...files.keys()]);
		for (const [name, text] of files) expect(out.get(name), name).toBe(text);
	});

	it('writes fields in canonical order whatever order they come in', () => {
		const w = words.find((x) => x.reviews && x.misspellings) as Required<Word>;
		expect(w).toBeDefined();
		const scrambled = Object.fromEntries(Object.entries(w).reverse()) as unknown as Word;
		scrambled.reviews = w.reviews.map(({ by, date, basis }) => ({ basis, date, by }));
		scrambled.misspellings = w.misspellings.map((m) => ({ bichig: m.bichig, roman: m.roman }));
		expect(wordLine(scrambled)).toBe(wordLine(w));
		expect(JSON.stringify(JSON.parse(wordLine(scrambled)))).toBe(JSON.stringify(w));
		const out = renderShards([scrambled]);
		expect(checkWordFiles(out, new Set([1]))).toEqual([]);
	});

	it('drops fields that are undefined', () => {
		const w = { ...words[0], pos: undefined, replacedBy: undefined };
		expect(wordLine(w)).not.toContain('pos');
	});

	it('gives the snapshot one file in bichig order', () => {
		const all = renderWordsJsonl(shuffle(words.slice(0, 500)));
		const lines = all.replace(/\n$/, '').split('\n');
		expect(lines).toHaveLength(500);
		const parsed = lines.map((l) => JSON.parse(l) as Word);
		for (let i = 1; i < parsed.length; i++) {
			const [a, b] = [parsed[i - 1], parsed[i]];
			expect(a.bichig < b.bichig || (a.bichig === b.bichig && a.id < b.id)).toBe(true);
		}
	});
});
