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
	const files = bindings(event).FILES;
	const [manifest, head] = await Promise.all([readManifest(files), readHead(files)]);
	return {
		snapshots: snapshotViews(manifest),
		today: exportView(head),
		next: nextSnapshotDay(new Date())
	};
}) satisfies PageServerLoad;
