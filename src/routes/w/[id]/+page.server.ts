import { error } from '@sveltejs/kit';
import { tabOf, tabPath } from '#lib/entry/tabs.ts';
import { confirming } from '#lib/server/editorial/deciding.ts';
import { entryPage } from '#lib/server/entry-page.ts';
import { positive } from '#lib/server/params.ts';
import type { Actions, PageServerLoad } from './$types';

export const load = ((event) => entryPage(event)) satisfies PageServerLoad;

/** An editor vouches for a word on its own page, and stays there: no other word is brought up. */
export const actions: Actions = confirming({
	number: (event) => positive(event.params.id) ?? error(404, 'No such entry'),
	back: (event, id) => tabPath(id, tabOf(event.url))
});
