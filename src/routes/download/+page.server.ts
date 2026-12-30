import { publicPage } from '#lib/server/cache.ts';
import {
	exportView,
	nextSnapshotDay,
	readHead,
	readManifest,
	snapshotViews
} from '#lib/server/downloads.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load = (async (event) => {
	publicPage(event, 300);
	const { FILES } = bindings(event);
	const [manifest, head] = await Promise.all([readManifest(FILES), readHead(FILES)]);
	return {
		snapshots: snapshotViews(manifest),
		today: exportView(head),
		/** What was changed in the definitions on the site; null until something is. */
		changes: head?.definitions
			? { href: `/data/${head.definitions.name}`, bytes: head.definitions.bytes }
			: null,
		next: nextSnapshotDay(new Date())
	};
}) satisfies PageServerLoad;
