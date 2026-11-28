import type { RequestEvent } from '@sveltejs/kit';

/**
 * Lets browsers keep a public page a short while. The page is the same for everyone but for
 * the account in its bar, so a signed-in person's copy is theirs alone and checked every time.
 */
export function publicPage(event: Pick<RequestEvent, 'setHeaders' | 'locals'>, seconds = 60): void {
	event.setHeaders({
		'cache-control': event.locals.user
			? 'private, no-cache'
			: `public, max-age=${seconds}, stale-while-revalidate=${seconds * 10}`,
		vary: 'cookie'
	});
}

/** Pages that are one person's, or carry a token or an address: never kept anywhere, never indexed. */
export function privatePage(event: Pick<RequestEvent, 'setHeaders'>): void {
	event.setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' });
}

const PRIVATE = /^\/(account|admin|review|signin|signout)(\/|$)/;

/**
 * A page behind a sign-in, or the sign-in itself, without its language prefix. The
 * header says `noindex` even where a crawler follows a link from elsewhere, and on
 * an error page or a redirect that never reaches the page's own `privatePage`.
 */
export const isPrivatePath = (path: string): boolean => PRIVATE.test(path);
