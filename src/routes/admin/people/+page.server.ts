import { positive } from '#lib/server/admin/forms.ts';
import { allowed } from '#lib/server/guard.ts';
import { searchPeople } from '#lib/server/admin/people.ts';
import { bindings } from '#lib/server/platform.ts';
import { ROLES, type Role } from '#lib/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	allowed(event, 'see-admin');
	const params = event.url.searchParams;
	const q = (params.get('q') ?? '').trim().slice(0, 64);
	const rawRole = params.get('role') ?? '';
	const role = (ROLES as readonly string[]).includes(rawRole) ? (rawRole as Role) : undefined;
	const rawBlocked = params.get('blocked');
	const blocked = rawBlocked === '1' ? true : rawBlocked === '0' ? false : undefined;
	const before = positive(params.get('before'));
	const result = await searchPeople(bindings(event).DB, { q, role, blocked }, { before });
	return {
		filter: {
			q,
			role: role ?? '',
			blocked: rawBlocked === '1' || rawBlocked === '0' ? rawBlocked : ''
		},
		people: result.items,
		next: result.next,
		paged: before !== null
	};
};
