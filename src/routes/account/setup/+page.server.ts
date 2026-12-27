import { fail, redirect } from '@sveltejs/kit';
import { SETUP_PARTS } from '#lib/contributors.ts';
import { nameInput } from '#lib/server/account.ts';
import { nameValues, readName, type NameError } from '#lib/server/auth/names.ts';
import { acceptTerms, setDisplay, setName } from '#lib/server/auth/service.ts';
import { nextOf, nextOr, safeNext, signedIn } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import type { Actions, PageServerLoad } from './$types';
import { privatePage } from '#lib/server/cache.ts';

export const load: PageServerLoad = (event) => {
	privatePage(event);
	const user = signedIn(event);
	if (user.ready) redirect(303, nextOr(event.url, nextOf(event.url)));
	return {
		number: user.id,
		values: nameValues(user.name ?? null),
		display: user.display,
		redirectTo: nextOf(event.url)
	};
};

export const actions: Actions = {
	default: async (event) => {
		const user = signedIn(event);
		const { DB } = bindings(event);
		const form = await event.request.formData();
		const next = nextOr(event.url, safeNext(form.get('redirectTo')));
		// Set up already, in another window: from here on the name is the account page's to change.
		if (user.ready) redirect(303, next);
		const input = nameInput(form);
		const display: 'named' | 'numbered' = form.get('display') === 'numbered' ? 'numbered' : 'named';
		const terms = form.get('terms') === 'yes';
		const name = readName(input, SETUP_PARTS);
		const errors: NameError[] = name.ok ? [] : name.errors;
		if (!name.ok || !terms) {
			return fail(400, { values: name.values, errors, display, terms, termsMissing: !terms });
		}
		await setName(DB, user.id, input, SETUP_PARTS);
		await setDisplay(DB, user.id, display);
		await acceptTerms(DB, user.id);
		redirect(303, next);
	}
};
