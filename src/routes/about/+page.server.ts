import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { liveWords, loadText } from '#lib/server/texts.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	publicPage(event, 300);
	const words = await liveWords(bindings(event).DB);
	return { text: loadText('about', event.url.pathname, { words }), words };
}) satisfies PageServerLoad;
