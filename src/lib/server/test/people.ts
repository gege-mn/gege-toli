// A small dictionary with a few contributors who have done a few things, for the tests of
// the contributors' pages: real entries from data/, seeded as the site seeds them, then
// suggestions, an edit and a change of role through the event log.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { toScript } from '@gege-mn/mongol-bichig';
import { formatContributor } from '../../contributors.ts';
import type { Word } from '../../words.ts';
import { changeEntry, getEntry } from '../entries.ts';
import { appendEvents } from '../events.ts';
import { seed } from '../seed.ts';

const DATA = join(import.meta.dirname, '../../../../data');

/** Ruled by contributor 1, and two that nobody has reviewed. */
export const ENTRY_IDS = [45279, 45709, 46144, 24817, 24818];

function realEntries(ids: readonly number[]): Map<string, string> {
	const files = new Map<string, string>();
	for (const file of readdirSync(join(DATA, 'words')).sort()) {
		const lines = readFileSync(join(DATA, 'words', file), 'utf8')
			.split('\n')
			.filter((line) => line && ids.includes((JSON.parse(line) as Word).id));
		if (lines.length > 0) files.set(file, lines.join('\n') + '\n');
	}
	return files;
}

const name = (given: string, father: string) => ({
	given: toScript(given),
	father: toScript(father)
});

/**
 * 1, the owner, named in all three scripts (data/contributors.jsonl); 2 shown by number; 3
 * named in bichig and Cyrillic, a reviewer; 4 named, who has done nothing; 5 named in bichig
 * only.
 */
export function contributorsFile(): string {
	const owner = readFileSync(join(DATA, 'contributors.jsonl'), 'utf8').split('\n')[0];
	return (
		[
			owner,
			formatContributor({ id: 2 }),
			formatContributor({
				id: 3,
				name: { bichig: name('dorji', 'bat'), cyrillic: { given: 'Дорж', father: 'Бат' } }
			}),
			formatContributor({ id: 4, name: { bichig: name('saran', 'bat') } }),
			formatContributor({ id: 5, name: { bichig: name('bolad', 'dorji') } })
		].join('\n') + '\n'
	);
}

const AT = '2026-11-28T10:00:00.000Z';

/**
 * Seeds the fixture into an empty, migrated database. Afterwards: 3 suggested twice and one
 * was accepted, was made a reviewer by 1, and reviewed 24818; 2 had a suggestion accepted; 5
 * has one open; 1 accepted both and edited an entry.
 */
export async function seedPeople(db: D1Database): Promise<void> {
	const { statements } = await seed(realEntries(ENTRY_IDS), contributorsFile());
	await db.batch(statements.map((s) => db.prepare(s)));
	await db.prepare("UPDATE users SET created_at = '2026-11-28T09:00:00.000Z' WHERE id > 1").run();
	await db.prepare("UPDATE users SET role = 'reviewer' WHERE id = 3").run();

	const open = (actor: number, suggestionId: number, wordId: number) => ({
		actor,
		type: 'suggestion.open' as const,
		wordId,
		suggestionId,
		data: { kind: 'edit', proposal: {} },
		at: AT
	});
	await appendEvents(db, [
		open(3, 1, 24818),
		open(3, 2, 24817),
		open(2, 3, 24817),
		open(5, 4, 24818),
		{ actor: 1, type: 'suggestion.accept', wordId: 24818, suggestionId: 1, data: {}, at: AT },
		{ actor: 1, type: 'suggestion.accept', wordId: 24817, suggestionId: 3, data: {}, at: AT },
		{
			actor: 1,
			type: 'role.change',
			subject: 3,
			data: { from: 'contributor', to: 'reviewer' },
			at: AT
		}
	]);

	const word = (await getEntry(db, 24818))!.word;
	await changeEntry(db, {
		type: 'word.edit',
		actor: 3,
		id: 24818,
		doc: { ...word, status: 'proposed', review: { by: 3, date: '2026-11-28', basis: 'reviewed' } }
	});
	const ruled = (await getEntry(db, 45279))!.word;
	await changeEntry(db, { type: 'word.edit', actor: 1, id: 45279, doc: { ...ruled, pos: 'noun' } });
}
