import type { FieldChange } from '../diff.ts';
import type { EntryLink } from '../history.ts';

import { getEntries } from './entries.ts';
import { people } from './people.ts';

const ENTRY_FIELDS: readonly string[] = ['variantOf', 'replacedBy'];

/**
 * Whom and what these changes name by number, by name: who checked an entry, the places it lies
 * in, its leading spelling, what replaced it.
 */
export async function named(db: D1Database, changes: readonly FieldChange[]) {
	const sides = (change: FieldChange): unknown[] =>
		'to' in change ? [change.from, change.to].flat() : [];
	const entries = changes.flatMap((c): unknown[] =>
		c.field === 'within'
			? [...c.from, ...c.to].map(({ place }) => place)
			: ENTRY_FIELDS.includes(c.field)
				? sides(c)
				: []
	);
	const reviews = changes.flatMap((c) => (c.field === 'reviews' ? [...c.from, ...c.to] : []));

	const [found, known] = await Promise.all([
		getEntries(
			db,
			entries.filter((id): id is number => typeof id === 'number')
		),
		people(
			db,
			reviews.map((review) => review.by)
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
