import { allowed, andBack, PASSKEY_CHECK } from '#lib/server/guard.ts';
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
			passkeyLink: andBack(event.url, PASSKEY_CHECK),
			setupLink: andBack(event.url, '/account/setup')
		}
	};
};
