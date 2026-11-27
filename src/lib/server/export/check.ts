import { checkContributors } from '../../contributors.ts';
import { checkEventFiles } from '../../events/check.ts';
import { checkWordFiles } from '../../words.ts';
import { checkHead } from './head.ts';
import { EXPORT_PREFIX } from './keys.ts';
import { listAll } from './r2.ts';

/** The export in R2, by its path under data/, and its head. */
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

/** Everything `check:data` says of these files and this head, were they data/. */
export async function checkExport(files: ReadonlyMap<string, string>, head: string | null) {
	const words = new Map<string, string>();
	const events = new Map<string, string>();
	for (const [name, text] of files) {
		if (name.startsWith('words/')) words.set(name.slice('words/'.length), text);
		if (name.startsWith('events/')) events.set(name.slice('events/'.length), text);
	}
	const people = checkContributors(files.get('contributors.jsonl') ?? '');
	const problems = [...people.problems, ...checkWordFiles(words, people.ids)];
	const ids = new Set<number>();
	for (const text of words.values()) {
		for (const m of text.matchAll(/^\{"id":(\d+),/gm)) ids.add(Number(m[1]));
	}
	const log = await checkEventFiles(events, { contributors: people.ids, words: ids });
	problems.push(...log.problems);
	if (head === null) problems.push('no head.json');
	else {
		const counts = { words: ids.size, contributors: people.ids.size, events: log.count };
		problems.push(...(await checkHead(head, files, counts, log.last)));
	}
	return problems;
}
