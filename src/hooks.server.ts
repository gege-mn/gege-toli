import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { loadUser } from '#lib/server/auth/hook.ts';
import { escapeScripts } from '#lib/ui/html.ts';
import {
	baseLocale,
	isUnlocalized,
	isVertical,
	LOCALE_COOKIE,
	isLocale,
	localeOfPath,
	localize
} from '#lib/shell/locale.ts';

export const handle: Handle = async ({ event, resolve }) => {
	const remembered = rememberedElsewhere(event);
	if (remembered) return remembered;

	event.locals.user = await loadUser(event);

	return paraglideMiddleware(event.request, async ({ locale }) => {
		const response = await resolve(event, {
			// The first paint is already in the language's mode: `app.html` has
			// these as placeholders.
			transformPageChunk: ({ html }) =>
				escapeScripts(html)
					.replace('%toli.lang%', locale)
					.replace('%toli.dir%', getTextDirection(locale))
					.replace('%toli.mode%', isVertical(locale) ? 'vertical' : 'horizontal')
		});
		if (!isUnlocalized(event.url.pathname)) response.headers.set('content-language', locale);
		return response;
	});
};

/**
 * A visitor who chose another language, opening a page of the bichig site, is
 * taken to the same page in their language. Only a choice does this, never the
 * browser's languages: a first visit always opens in bichig, and an address
 * with a prefix is shown as it is, since it says which language it is in.
 */
function rememberedElsewhere(event: RequestEvent): Response | undefined {
	const { request, url } = event;
	if (request.method !== 'GET' || request.headers.get('sec-fetch-dest') !== 'document') return;
	if (localeOfPath(url.pathname) !== baseLocale || isUnlocalized(url.pathname)) return;
	const chosen = event.cookies.get(LOCALE_COOKIE);
	if (!isLocale(chosen) || chosen === baseLocale) return;
	return new Response(null, {
		status: 307,
		headers: {
			location: localize(url.pathname + url.search, chosen),
			vary: 'cookie',
			'cache-control': 'no-store'
		}
	});
}
