// Ties the definitions to the entries of data/ anew: rewrites the `words` of every line of
// definitions/definitions.jsonl, and nothing else in it. Run it whenever the word list changes.
// definitions/changes.jsonl is only ever added to, each line under a hash in the log: the seed
// ties one of the set as it is tied here, and one written on the site to the entries it names.
//
//   pnpm run definitions
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatDefinition, linker, type Definition, type Letters } from '../src/lib/definitions.ts';
import type { Word } from '../src/lib/words.ts';

const root = join(import.meta.dirname, '..');
const file = join(root, 'definitions/definitions.jsonl');
const lines = <T>(path: string) =>
	readFileSync(path, 'utf8')
		.split('\n')
		.filter(Boolean)
		.map((line) => JSON.parse(line) as T);

const dir = join(root, 'data/words');
const words = readdirSync(dir).flatMap((f) => lines<Word>(join(dir, f)));
const letters = readFileSync(join(root, 'definitions/letters.json'), 'utf8');
const entriesOf = linker(words, JSON.parse(letters) as Letters);

let changed = 0;
const definitions = lines<Definition>(file).map((definition) => {
	const ids = entriesOf(definition);
	if (ids.join() !== definition.words.join()) changed += 1;
	return { ...definition, words: ids };
});
writeFileSync(file, definitions.map((d) => formatDefinition(d) + '\n').join(''));

const tied = definitions.filter((d) => d.words.length > 0).length;
const entries = new Set(definitions.flatMap((d) => d.words)).size;
console.log(
	`${tied} of ${definitions.length} definitions tied to ${entries} entries, ${changed} of them changed`
);
