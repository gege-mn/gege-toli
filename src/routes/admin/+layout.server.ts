import { allowed, hereOf, PASSKEY_CHECK, routeWithNext } from '#lib/server/guard.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = (event) => {
	const viewer = allowed(event, 'see-admin');
	// Who may see what here depends on the person: nothing of it is cached.
	event.setHeaders({ 'cache-control': 'private, no-store' });
	return {
		viewer: {
			id: viewer.id,
			role: viewer.role,
			ready: viewer.ready,
			passkeyFresh: viewer.passkeyFresh,
			passkeyLink: routeWithNext(event.url, PASSKEY_CHECK, hereOf(event.url)),
			setupLink: routeWithNext(event.url, '/account/setup', hereOf(event.url))
		}
	};
};
