import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { paraglideMiddleware } from '#lib/paraglide/server.js';
import { getTextDirection } from '#lib/paraglide/runtime.js';
import { loadUser } from '#lib/server/auth/hook.ts';
import { isPrivatePath } from '#lib/server/cache.ts';
import { isDevelopment, isLocalHost, isSiteHost } from '#lib/server/auth/origin.ts';
import { securityHeaders, withHeaders } from '#lib/server/headers.ts';
import { bindings } from '#lib/server/platform.ts';
import { escapePage } from '#lib/ui/html.ts';
import { FACE_COOKIE, faceOf } from '#lib/shell/faces.ts';
import {
	baseLocale,
	delocalize,
	isUnlocalized,
	isVertical,
	LOCALE_COOKIE,
	isLocale,
	localeOfPath,
	localize
} from '#lib/shell/locale.ts';

export const handle: Handle = async (input) => {
	const response = await answer(input);
	const origin = originOf(input.event);
	return origin ? withHeaders(response, securityHeaders(origin)) : response;
};

const answer: Handle = async ({ event, resolve }) => {
	const elsewhere = misdirected(event);
	if (elsewhere) return elsewhere;
	const remembered = rememberedElsewhere(event);
	if (remembered) return remembered;

	event.locals.user = await loadUser(event);
	const face = faceOf(event.cookies.get(FACE_COOKIE));

	return paraglideMiddleware(event.request, async ({ locale }) => {
		const response = await resolve(event, {
			// The first paint is already in the language's mode and the reader's face:
			// `app.html` has these as placeholders.
			transformPageChunk: ({ html }) =>
				escapePage(html)
					.replace('%toli.lang%', locale)
					.replace('%toli.dir%', getTextDirection(locale))
					.replace('%toli.mode%', isVertical(locale) ? 'vertical' : 'horizontal')
					.replace('%toli.face%', face.id)
					.replace('%toli.font%', face.file)
		});
		if (!isUnlocalized(event.url.pathname)) response.headers.set('content-language', locale);
		if (isPrivatePath(delocalize(event.url.pathname)))
			response.headers.set('x-robots-tag', 'noindex, nofollow');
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

/**
 * A request to any host but `ORIGIN`'s is not served: a page is sent to the
 * same address on the site's own host, anything else refused. So the site
 * answers only as itself, and development (`ORIGIN` on localhost) can never be
 * what a deployed site runs as: a request reaching it is for toli.gege.mn.
 */
function originOf(event: RequestEvent): string | undefined {
	try {
		return bindings(event)?.ORIGIN;
	} catch {
		// Prerendering has no bindings.
		return undefined;
	}
}

function misdirected(event: RequestEvent): Response | undefined {
	const origin = originOf(event);
	if (!origin || isSiteHost(event.url, origin)) return;
	const headers = { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' };
	if (isLocalHost(event.url.hostname) && !isDevelopment(origin)) {
		return new Response(
			`ORIGIN is ${origin}, but this is ${event.url.host}. For local development, copy .dev.vars.example to .dev.vars.\n`,
			{ status: 500, headers }
		);
	}
	const { method } = event.request;
	if (method === 'GET' || method === 'HEAD') {
		return new Response(null, {
			status: 308,
			headers: { ...headers, location: new URL(event.url.pathname + event.url.search, origin).href }
		});
	}
	return new Response('Misdirected request\n', { status: 421, headers });
}
