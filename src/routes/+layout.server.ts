import { origin } from '#lib/server/platform.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = (event) => ({
	user: event.locals.user,
	origin: origin(event)
});
