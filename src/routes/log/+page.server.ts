import { redirect } from '@sveltejs/kit';
import { publicPage } from '#lib/server/cache.ts';
import { readHead } from '#lib/server/downloads.ts';
import { positive } from '#lib/server/params.ts';
import { head } from '#lib/server/events.ts';
import { logPage } from '#lib/server/history.ts';
import { bindings } from '#lib/server/platform.ts';
import { localize } from '#lib/shell/locale.ts';
import type { PageServerLoad } from './$types';

/** How much there is to download to check the log, 0 before anything is published. */
async function published(files: R2Bucket | undefined): Promise<number> {
	const events = (await readHead(files))?.files.filter((file) => file.name.startsWith('events/'));
	return events?.reduce((sum, file) => sum + file.bytes, 0) ?? 0;
}

export const load = (async (event) => {
	// The "go to an event" form asks by query, so it works without JavaScript.
	const asked = event.url.searchParams.get('event');
	if (asked !== null) {
		const n = positive(asked.trim());
		redirect(303, localize(n === null ? '/log' : `/log/${n}`));
	}
	const env = bindings(event);
	const before = positive(event.url.searchParams.get('before'));
	publicPage(event, 30);
	const [last, bytes, page] = await Promise.all([
		head(env.DB),
		published(env.FILES),
		logPage(env.DB, before)
	]);
	return { before, head: last, bytes, ...page };
}) satisfies PageServerLoad;
