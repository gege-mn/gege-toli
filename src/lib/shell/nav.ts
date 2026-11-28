import { m } from '#lib/paraglide/messages.js';
import type { IconName } from '#lib/ui/icons.ts';
import type { Message } from '#lib/ui/words.ts';

export interface Place {
	id: 'search' | 'changes' | 'contributors' | 'download' | 'about';
	/** The route's address, as bichig has it (`localize` puts the language in front). */
	path: string;
	icon: IconName;
	label: Message;
	/** The routes that belong to it, by their id's first part. */
	routes: RegExp;
}

/**
 * The places of the site, in order: the tool bar at the foot of every page.
 * Search is the home page. Suggestions and the review queue are the work on
 * the changes, so they count as that place.
 */
export const PLACES: readonly Place[] = [
	{
		id: 'search',
		path: '/',
		icon: 'search',
		label: m.navSearch,
		routes: /^\/(search|s|w|new)?(\/|$)/
	},
	{
		id: 'changes',
		path: '/changes',
		icon: 'changes',
		label: m.navChanges,
		routes: /^\/(changes|log|suggestions|review)(\/|$)/
	},
	{
		id: 'contributors',
		path: '/contributors',
		icon: 'people',
		// Short enough for the tool bar on a phone; the page's own title says more.
		label: m.navPeople,
		routes: /^\/(contributors|u)(\/|$)/
	},
	{
		id: 'download',
		path: '/download',
		icon: 'download',
		label: m.navDownload,
		routes: /^\/download(\/|$)/
	},
	{
		id: 'about',
		path: '/about',
		icon: 'about',
		label: m.navAbout,
		routes: /^\/(about|policy|terms|privacy)(\/|$)/
	}
];

/** Which place a route belongs to, if any. */
export const placeOf = (routeId: string | null | undefined): Place | undefined =>
	routeId ? PLACES.find((place) => place.routes.test(routeId)) : undefined;
