import { redirect } from '@sveltejs/kit';
import { signOut } from '#lib/server/auth/service.ts';
import { bindings } from '#lib/server/platform.ts';
import { localeOfPath, localize } from '#lib/shell/locale.ts';
import type { RequestHandler } from './$types';

const home = (url: URL) => localize('/', localeOfPath(url.pathname));

// The account menu's form posts here; SvelteKit's origin check covers it, as
// it does every form post.
export const POST: RequestHandler = async (event) => {
	const env = bindings(event);
	await signOut(env.DB, env, event.cookies);
	redirect(303, home(event.url));
};

// Opening the address signs nobody out: a link or a prefetch must not.
export const GET: RequestHandler = ({ url }) => redirect(303, home(url));
