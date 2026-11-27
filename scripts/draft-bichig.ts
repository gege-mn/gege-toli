// Drafts the bichig of interface text from its Cyrillic, as romanization for
// src/lib/shell/text.ts: what @gege-mn/gege-converter writes, and how the
// dictionary already spells each word (with its review status).
//
//   pnpm run draft 'Хуудас олдсонгүй' 'Нэвтрэх'
//
// A draft, not an answer: settle the words against the dictionary, run the
// tests (they lint every string), and leave it for the owner's review.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { convert, fromScript } from '@gege-mn/gege-converter';

const dir = join(import.meta.dirname, '../data/words');
const known = new Map<string, string[]>();
for (const file of readdirSync(dir)) {
	for (const line of readFileSync(join(dir, file), 'utf8').split('\n')) {
		if (!line) continue;
		const word = JSON.parse(line) as { roman: string; cyrillic: string[]; status: string };
		for (const spelling of word.cyrillic) {
			known.set(spelling, [...(known.get(spelling) ?? []), `${word.roman} (${word.status})`]);
		}
	}
}

const romanize = (script: string) =>
	script
		.split(' ')
		.map((word) => {
			try {
				return fromScript(word);
			} catch {
				return word;
			}
		})
		.join(' ');

for (const text of process.argv.slice(2)) {
	console.log(text);
	console.log(`  converter:  ${romanize(convert(text))}`);
	for (const word of text
		.toLowerCase()
		.split(/[\s.,?!]+/)
		.filter(Boolean)) {
		console.log(`  ${word}: ${(known.get(word) ?? ['not in the dictionary']).join(', ')}`);
	}
}
