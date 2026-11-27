import { fail, redirect } from '@sveltejs/kit';
import { nameInput } from '#lib/server/account.ts';
import { nameValues } from '#lib/server/auth/names.ts';
import {
	deleteAccount,
	listPasskeys,
	passkeyRecent,
	removePasskey,
	renamePasskey,
	setDisplay,
	setName,
	signOutEverywhere
} from '#lib/server/auth/service.ts';
import { nextOf, ready, signedIn } from '#lib/server/guard.ts';
import { bindings } from '#lib/server/platform.ts';
import { atLeast } from '#lib/session.ts';
import { localeOfPath, localizeAt } from '#lib/shell/locale.ts';
import type { Actions, PageServerLoad } from './$types';
import { privatePage } from '#lib/server/cache.ts';

export const load: PageServerLoad = async (event) => {
	privatePage(event);
	const user = ready(event);
	// `?passkey=1` is where an editor action sends someone to confirm a passkey first.
	const check = event.url.searchParams.has('passkey');
	const redirectTo = nextOf(event.url);
	if (check && user.passkeyFresh && redirectTo) redirect(303, redirectTo);
	const env = bindings(event);
	const passkeys = await listPasskeys(env.DB, user.id);
	return {
		number: user.id,
		role: user.role,
		display: user.display,
		values: nameValues(user.name ?? null),
		passkeys: passkeys.map((p) => ({
			id: p.id,
			name: p.name,
			createdAt: p.createdAt,
			usedAt: p.usedAt
		})),
		passkeyFresh: user.passkeyFresh,
		/** Adding or removing a passkey, and deleting the account, need a check in the last 5 minutes. */
		passkeyRecent: await passkeyRecent(env.DB, env, event.cookies, user),
		/** Editor actions need a passkey checked in the last 12 hours. */
		editor: atLeast(user.role, 'editor'),
		check,
		redirectTo
	};
};

export const actions: Actions = {
	name: async (event) => {
		const user = ready(event);
		const result = await setName(
			bindings(event).DB,
			user.id,
			nameInput(await event.request.formData())
		);
		if (!result.ok)
			return fail(400, { form: 'name', values: result.values, errors: result.errors });
		return { form: 'name', saved: true };
	},

	display: async (event) => {
		const user = ready(event);
		const display = (await event.request.formData()).get('display');
		if (!(await setDisplay(bindings(event).DB, user.id, display))) {
			return fail(400, { form: 'display' });
		}
		return { form: 'display', saved: true };
	},

	rename: async (event) => {
		const user = ready(event);
		const form = await event.request.formData();
		const id = form.get('id');
		if (typeof id !== 'string') return fail(400, { form: 'passkeys', code: 'none' });
		const done = await renamePasskey(bindings(event).DB, user.id, id, form.get('name'));
		return done ? { form: 'passkeys', renamed: id } : fail(404, { form: 'passkeys', code: 'none' });
	},

	remove: async (event) => {
		const user = ready(event);
		const id = (await event.request.formData()).get('id');
		if (typeof id !== 'string') return fail(400, { form: 'passkeys', code: 'none' });
		const env = bindings(event);
		const result = await removePasskey(env.DB, env, event.cookies, user, id, {
			locale: localeOfPath(event.url.pathname)
		});
		if (!result.ok)
			return fail(result.code === 'none' ? 404 : 403, { form: 'passkeys', code: result.code });
		return { form: 'passkeys', removed: true };
	},

	everywhere: async (event) => {
		const user = ready(event);
		const env = bindings(event);
		await signOutEverywhere(env.DB, env, event.cookies, user.id);
		redirect(303, localizeAt(event.url, '/'));
	},

	// Someone who signed in but would not accept the terms may still take their address away.
	delete: async (event) => {
		const user = signedIn(event);
		const env = bindings(event);
		if ((await event.request.formData()).get('sure') !== 'yes') {
			return fail(400, { form: 'delete', code: 'unsure' });
		}
		const result = await deleteAccount(env.DB, env, event.cookies, user);
		if (!result.ok) return fail(403, { form: 'delete', code: result.code });
		redirect(303, localizeAt(event.url, '/signin?deleted'));
	}
};
