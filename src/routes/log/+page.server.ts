import { redirect } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { positive } from '#lib/server/params.ts';
import { head } from '#lib/server/events.ts';
import { logPage } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import { localize } from '#lib/shell/locale.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	// The "go to an event" form asks by query, so it works without JavaScript.
	const asked = event.url.searchParams.get('event');
	if (asked !== null) {
		const n = positive(asked.trim());
		redirect(303, localize(n === null ? '/log' : `/log/${n}`));
	}
	const db = bindings(event).DB;
	const before = positive(event.url.searchParams.get('before'));
	publicPage(event, 30);
	return { before, head: await head(db), ...(await logPage(db, before)) };
}) satisfies PageServerLoad;
