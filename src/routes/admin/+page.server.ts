import { admin } from '#lib/server/admin/page-guard.ts';
import { overview } from '#lib/server/admin/people.ts';
import { bindings } from '#lib/server/platform.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const viewer = admin(event);
	return { overview: await overview(bindings(event).DB, viewer.id, new Date()) };
};
