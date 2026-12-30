import { error } from '@sveltejs/kit';
import { tabOf, tabPath } from '#lib/entry/tabs.ts';
import { definitionsOf } from '#lib/server/definitions.ts';
import { confirming } from '#lib/server/editorial/deciding.ts';
import { entryPage } from '#lib/server/entry-page.ts';
import { positive } from '#lib/server/params.ts';
import { people } from '#lib/server/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Actions, PageServerLoad } from './$types';

export const load = (async (event) => {
	const page = await entryPage(event);
	const { said } = page;
	if (!said) return { ...page, saidIn: null };
	// Whose what another word's phrase says of this one is: the definition's that has the phrase.
	const db = bindings(event).DB;
	const { text, meaning } = said.phrase;
	const saidIn = (await definitionsOf(db, said.by.id)).find(({ senses }) =>
		senses.some(({ phrases }) => phrases?.some((p) => p.text === text && p.meaning === meaning))
	);
	return {
		...page,
		saidIn: saidIn ? { n: saidIn.n, writers: saidIn.writers } : null,
		people: { ...page.people, ...(await people(db, saidIn?.writers ?? [])) }
	};
}) satisfies PageServerLoad;

/** An editor vouches for a word on its own page, and stays there: no other word is brought up. */
export const actions: Actions = confirming({
	number: (event) => positive(event.params.id) ?? error(404, 'No such entry'),
	back: (event, id) => tabPath(id, tabOf(event.url))
});
