// The sync workflow runs this before replacing data/ and definitions/changes.jsonl:
// `node scripts/check-sync.ts <repository> <export dir>`, the export dir holding head.json,
// data/events/ and, once a definition has changed, definitions/changes.jsonl. It exits 1,
// saying why, when the site's export does not continue what is committed (src/lib/events/sync.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkSync, type SyncSide } from '../src/lib/events/sync.ts';

const [repository, exportDir] = process.argv.slice(2);
if (!repository || !exportDir) {
	console.error('usage: node scripts/check-sync.ts <repository> <export dir>');
	process.exit(2);
}

const read = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : null);

function side(root: string, head: string): SyncSide {
	const events = join(root, 'data/events');
	return {
		head: read(join(root, head)),
		events: new Map(
			existsSync(events)
				? readdirSync(events).map((f) => [f, readFileSync(join(events, f), 'utf8')] as const)
				: []
		),
		changes: read(join(root, 'definitions/changes.jsonl'))
	};
}

const problems = checkSync(side(repository, 'data/head.json'), side(exportDir, 'head.json'));
if (problems.length > 0) {
	for (const p of problems) console.error(`::error::${p}`);
	process.exit(1);
}
console.log('The export continues the committed log.');
