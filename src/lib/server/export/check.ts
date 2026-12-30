import { checkContributors } from '../../contributors.ts';
import { checkChanges } from '../../events/changes.ts';
import { checkEventFiles } from '../../events/check.ts';
import { checkWordFiles } from '../../words.ts';
import { checkHead } from './head.ts';
import { CHANGES_NAME, EXPORT_PREFIX } from './keys.ts';
import { listAll } from './r2.ts';

/** The export in R2, by its path under `export/`, and its head. */
export async function readExport(bucket: R2Bucket) {
	const files = new Map<string, string>();
	let head: string | null = null;
	for (const key of (await listAll(bucket, EXPORT_PREFIX)).keys()) {
		const text = (await (await bucket.get(key))?.text()) ?? '';
		const name = key.slice(EXPORT_PREFIX.length);
		if (name === 'head.json') head = text;
		else files.set(name, text);
	}
	return { files, head };
}

/** Everything `check:data` says of these files and this head, were they data/ and definitions/. */
export async function checkExport(exported: ReadonlyMap<string, string>, head: string | null) {
	const changes = exported.get(CHANGES_NAME) ?? null;
	const files = new Map([...exported].filter(([name]) => name !== CHANGES_NAME));
	const words = new Map<string, string>();
	const events = new Map<string, string>();
	for (const [name, text] of files) {
		if (name.startsWith('words/')) words.set(name.slice('words/'.length), text);
		if (name.startsWith('events/')) events.set(name.slice('events/'.length), text);
	}
	const people = checkContributors(files.get('contributors.jsonl') ?? '');
	const ids = new Set<number>();
	for (const text of words.values()) {
		for (const m of text.matchAll(/^\{"id":(\d+),/gm)) ids.add(Number(m[1]));
	}
	const log = checkEventFiles(events, { contributors: people.ids, words: ids });
	const problems = [
		...people.problems,
		...checkWordFiles(words, people.ids),
		...log.problems,
		...checkChanges(changes, { contributors: people.ids, words: ids, events: log.definitions })
	];
	if (head === null) problems.push('no head.json');
	else {
		const counts = { words: ids.size, contributors: people.ids.size, events: log.count };
		problems.push(...(await checkHead(head, files, counts, log.last, changes)));
	}
	return problems;
}
