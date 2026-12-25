import { error } from '@sveltejs/kit';
import { groupOf, NAME_GROUPS, NAMES, type Names } from '#lib/names.ts';
import { publicPage } from '#lib/server/cache.ts';
import {
	nameCounts,
	named,
	nameLetters,
	namesFrom,
	popularNames,
	type Named
} from '#lib/server/lists.ts';
import { positive } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

/** How many people's names a page has. */
const PEOPLE = 120;
/** A longer list is opened a letter at a time. */
const LONG = 400;

interface List {
	letters: string[];
	/** The letter it is open at; null where all of it is there. */
	letter: string | null;
	names: (Named & { bearers?: number })[];
	/** The `from` of the next page; null on the last. */
	next: number | null;
}

/** People's names: those most people bear, or all that start with a letter, a page at a time. */
async function people(db: D1Database, letter: string | null, from: number | null): Promise<List> {
	const letters = await nameLetters(db);
	if (letter !== null && !letters.includes(letter)) error(404);
	const { names, next } =
		letter === null
			? { names: await popularNames(db, PEOPLE), next: null }
			: await namesFrom(db, letter, from, PEOPLE);
	return {
		letters,
		letter,
		names: names.map(({ bearers, ...entry }) => ({ entry, bearers })),
		next
	};
}

const initial = ({ entry }: Named) => entry.cyrillic[0][0].toUpperCase();

async function things(db: D1Database, of: Names, asked: string | null): Promise<List> {
	const names = await named(db, of);
	const letters = [...new Set(names.map(initial))];
	const letter = names.length > LONG ? (asked ?? letters[0]) : null;
	if (letter !== null && !letters.includes(letter)) error(404);
	return {
		letters,
		letter,
		names: letter === null ? names : names.filter((name) => initial(name) === letter),
		next: null
	};
}

export const load: PageServerLoad = async (event) => {
	const of = NAMES.find((name) => name === event.params.of);
	if (!of) error(404);
	const db = bindings(event).DB;
	const query = event.url.searchParams;
	const letter = query.get('letter');
	const [counts, list] = await Promise.all([
		nameCounts(db),
		of === 'person' ? people(db, letter, positive(query.get('from'))) : things(db, of, letter)
	]);
	if (!counts[of]) error(404);
	publicPage(event);
	const group = groupOf(of);
	return {
		of,
		group,
		count: counts[of],
		beside: NAME_GROUPS[group].flatMap((name: Names) => {
			const count = counts[name];
			return count ? [{ name, count }] : [];
		}),
		...list
	};
};
