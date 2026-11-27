import { admin, passkeyLink, routeWithNext, hereOf } from '#lib/server/admin/page-guard.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = (event) => {
	const viewer = admin(event);
	// Who may see what here depends on the person: nothing of it is cached.
	event.setHeaders({ 'cache-control': 'private, no-store' });
	return {
		viewer: {
			id: viewer.id,
			role: viewer.role,
			ready: viewer.ready,
			passkeyFresh: viewer.passkeyFresh,
			passkeyLink: passkeyLink(event.url),
			setupLink: routeWithNext(event.url, '/account/setup', hereOf(event.url))
		}
	};
};
