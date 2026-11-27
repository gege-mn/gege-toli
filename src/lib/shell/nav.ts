import { m } from '#lib/paraglide/messages.js';
import type { IconName } from '#lib/ui/icons.ts';
import type { Message } from '#lib/ui/words.ts';

export interface Place {
	id: 'search' | 'suggestions' | 'changes' | 'download' | 'about';
	/** The route's address, as bichig has it (`localize` puts the language in front). */
	path: string;
	icon: IconName;
	label: Message;
	/** The routes that belong to it, by their id's first part. */
	routes: RegExp;
}

/** The navigation of every page, in order. Search is the home page. */
export const PLACES: readonly Place[] = [
	{
		id: 'search',
		path: '/',
		icon: 'search',
		label: m.navSearch,
		routes: /^\/(search|s|w|new)?(\/|$)/
	},
	{
		id: 'suggestions',
		path: '/suggestions',
		icon: 'suggest',
		label: m.navSuggestions,
		routes: /^\/(suggestions|review)(\/|$)/
	},
	{
		id: 'changes',
		path: '/changes',
		icon: 'changes',
		label: m.navChanges,
		routes: /^\/(changes|log|contributors|u)(\/|$)/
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
