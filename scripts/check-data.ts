import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkContributors } from '../src/lib/contributors.ts';
import { checkWordFiles, hasRawInvisible } from '../src/lib/words.ts';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'data/words');
const files = new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const contributors = checkContributors(readFileSync(join(root, 'data/contributors.jsonl'), 'utf8'));
const problems = [...contributors.problems, ...checkWordFiles(files, contributors.ids)];

const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root })
	.toString()
	.split('\n')
	.filter((f) => /\.(ts|js|svelte|json|jsonc|md|html|css|yml|yaml|txt)$/.test(f));
for (const file of tracked) {
	if (hasRawInvisible(readFileSync(join(root, file), 'utf8'))) {
		problems.push(`${file}: raw invisible character; write \\uXXXX`);
	}
}

if (problems.length > 0) {
	for (const p of problems.slice(0, 50)) console.error(p);
	if (problems.length > 50) console.error(`… and ${problems.length - 50} more`);
	process.exit(1);
}
const count = [...files.values()].reduce((n, t) => n + t.split('\n').length - 1, 0);
console.log(`ok: ${count} words in ${files.size} files`);
