import type { FieldChange } from '../diff.ts';
import type { EntryLink } from '../history.ts';
import type { Word } from '../words.ts';
import { getEntries } from './entries.ts';
import { people } from './people.ts';

const ENTRY_FIELDS: readonly string[] = ['within', 'variantOf', 'replacedBy'];

/**
 * Whom and what these changes name by number, by name: who checked an entry, the places it lies
 * in, its leading spelling, what replaced it.
 */
export async function named(db: D1Database, changes: readonly FieldChange[]) {
	const sides = (change: FieldChange): unknown[] =>
		'to' in change ? [change.from, change.to].flat() : [];
	const entries = changes.filter((c) => ENTRY_FIELDS.includes(c.field)).flatMap(sides);
	const reviews = changes.filter((c) => c.field === 'review').flatMap(sides);

	const [found, known] = await Promise.all([
		getEntries(
			db,
			entries.filter((id): id is number => typeof id === 'number')
		),
		people(
			db,
			reviews.map((review) => (review as Word['review'])?.by)
		)
	]);
	return {
		people: known,
		entries: Object.fromEntries(
			[...found].map(([id, { word }]): [number, EntryLink] => [
				id,
				{
					id,
					bichig: word.bichig,
					roman: word.roman,
					cyrillic: word.cyrillic,
					status: word.status
				}
			])
		)
	};
}
