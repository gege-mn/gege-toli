import { error } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { nameLetters, namesFrom, popularNames } from '#lib/server/lists.ts';
import { positive } from '#lib/server/params.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

const NAMES = 120;

export const load: PageServerLoad = async (event) => {
	const db = bindings(event).DB;
	const query = event.url.searchParams;
	const letter = query.get('letter');
	const letters = await nameLetters(db);
	if (letter !== null && !letters.includes(letter)) error(404);
	publicPage(event);
	const { names, next } =
		letter === null
			? { names: await popularNames(db, NAMES), next: null }
			: await namesFrom(db, letter, positive(query.get('from')), NAMES);
	return { letters, letter, names, next };
};
