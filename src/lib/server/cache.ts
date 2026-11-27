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

/** Pages that are one person's, or carry a token or an address: never kept anywhere. */
export function privatePage(event: Pick<RequestEvent, 'setHeaders'>): void {
	event.setHeaders({ 'cache-control': 'private, no-store' });
}

/** A whole number from 1 as written in an address, or null: no signs, no leading zeros. */
export const positive = (text: string | null | undefined): number | null =>
	text && /^[1-9]\d{0,14}$/.test(text) ? Number(text) : null;
