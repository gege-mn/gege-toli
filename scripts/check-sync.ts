// The sync workflow runs this before replacing data/: `node scripts/check-sync.ts
// <committed data dir> <export dir>`, the export dir holding head.json and
// data/events/. It exits 1, saying why, when the site's export does not
// continue the committed log (src/lib/events/sync.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkSync, type SyncSide } from '../src/lib/events/sync.ts';

const [committedDir, exportDir] = process.argv.slice(2);
if (!committedDir || !exportDir) {
	console.error('usage: node scripts/check-sync.ts <data dir> <export dir>');
	process.exit(2);
}

function side(head: string, events: string): SyncSide {
	return {
		head: existsSync(head) ? readFileSync(head, 'utf8') : null,
		events: new Map(
			existsSync(events)
				? readdirSync(events).map((f) => [f, readFileSync(join(events, f), 'utf8')] as const)
				: []
		)
	};
}

const problems = checkSync(
	side(join(committedDir, 'head.json'), join(committedDir, 'events')),
	side(join(exportDir, 'head.json'), join(exportDir, 'data', 'events'))
);
if (problems.length > 0) {
	for (const p of problems) console.error(`::error::${p}`);
	process.exit(1);
}
console.log('The export continues the committed log.');
