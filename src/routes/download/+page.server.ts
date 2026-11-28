import { publicPage } from '#lib/server/cache.ts';
import {
	exportView,
	nextSnapshotDay,
	readHead,
	readManifest,
	snapshotViews
} from '#lib/server/downloads.ts';
import { bindings } from '#lib/server/platform.ts';
import { liveWords } from '#lib/server/texts.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	publicPage(event, 300);
	const env = bindings(event);
	const [manifest, head, words] = await Promise.all([
		readManifest(env.FILES),
		readHead(env.FILES),
		liveWords(env.DB)
	]);
	return {
		words,
		snapshots: snapshotViews(manifest),
		today: exportView(head),
		next: nextSnapshotDay(new Date())
	};
}) satisfies PageServerLoad;
