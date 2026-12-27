import { waitingFor } from '#lib/server/editorial/pages.ts';
import { bindings, origin } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const { user } = event.locals;
	return {
		user,
		/** How many suggestions wait for them, at the head of every page. */
		waiting: user && can(user, 'see-queue') ? await waitingFor(bindings(event).DB, user) : null,
		origin: origin(event)
	};
};
