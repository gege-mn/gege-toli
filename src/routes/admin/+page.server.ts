import { allowed } from '#lib/server/guard.ts';
import { overview } from '#lib/server/admin/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const viewer = allowed(event, 'see-admin');
	return { overview: await overview(bindings(event).DB, viewer.id, new Date()) };
};
