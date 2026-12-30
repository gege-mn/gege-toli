import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkContributors } from '../src/lib/contributors.ts';
import { checkDefinitions } from '../src/lib/definitions.ts';
import { checkChanges } from '../src/lib/events/changes.ts';
import { checkEventFiles } from '../src/lib/events/check.ts';
import { checkHead } from '../src/lib/server/export/head.ts';
import { checkWordFiles, hasRawInvisible } from '../src/lib/words.ts';

const root = join(import.meta.dirname, '..');
const data = join(root, 'data');
const read = (dir: string) =>
	new Map(readdirSync(dir).map((f) => [f, readFileSync(join(dir, f), 'utf8')] as const));

const files = read(join(data, 'words'));
const contributorsText = readFileSync(join(data, 'contributors.jsonl'), 'utf8');
const contributors = checkContributors(contributorsText);
const problems = [...contributors.problems, ...checkWordFiles(files, contributors.ids)];
// One at a time: a chain broken at its start has a problem a line, more than a call takes arguments.
const report = (found: readonly string[]) => found.forEach((p) => problems.push(p));
const wordIds = new Set<number>();
for (const text of files.values()) {
	for (const m of text.matchAll(/^\{"id":(\d+),/gm)) wordIds.add(Number(m[1]));
}

const changesFile = join(root, 'definitions/changes.jsonl');
const changes = existsSync(changesFile) ? readFileSync(changesFile, 'utf8') : null;

let events: ReturnType<typeof checkEventFiles> | null = null;
const eventFiles = existsSync(join(data, 'events')) ? read(join(data, 'events')) : null;
if (eventFiles) {
	events = checkEventFiles(eventFiles, { contributors: contributors.ids, words: wordIds });
	report(events.problems);
}
if (existsSync(join(data, 'head.json'))) {
	const exported = new Map<string, string>([['contributors.jsonl', contributorsText]]);
	for (const [f, text] of files) exported.set(`words/${f}`, text);
	for (const [f, text] of eventFiles ?? []) exported.set(`events/${f}`, text);
	const counts = {
		words: wordIds.size,
		contributors: contributors.ids.size,
		events: events?.count ?? 0
	};
	const head = readFileSync(join(data, 'head.json'), 'utf8');
	report(await checkHead(head, exported, counts, events?.last ?? null, changes));
}
report(
	checkChanges(changes, {
		contributors: contributors.ids,
		words: wordIds,
		events: events?.definitions ?? []
	})
);

const definitions = join(root, 'definitions/definitions.jsonl');
if (existsSync(definitions)) {
	const rejected = new Set<number>();
	for (const text of files.values())
		for (const m of text.matchAll(/^\{"id":(\d+),.*"status":"rejected"/gm))
			rejected.add(Number(m[1]));
	const live = new Set([...wordIds].filter((id) => !rejected.has(id)));
	report(checkDefinitions(readFileSync(definitions, 'utf8'), live));
}

const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root })
	.toString()
	.split('\n')
	.filter((f) => /\.(ts|js|svelte|json|jsonc|md|html|css|sql|yml|yaml|txt)$/.test(f))
	// Git still tracks a file whose deletion is not staged.
	.filter((f) => existsSync(join(root, f)));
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
const tail = events ? `, ${events.count} events in ${eventFiles?.size ?? 0} files` : '';
console.log(`ok: ${count} words in ${files.size} files${tail}`);
