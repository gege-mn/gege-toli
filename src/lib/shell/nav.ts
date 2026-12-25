import { m } from '#lib/paraglide/messages.js';
import type { Message } from '#lib/ui/words.ts';

export interface Place {
	/** The route's address, as bichig has it (`localize` puts the language in front). */
	path: string;
	label: Message;
}

/** The parts of the dictionary that have a page of their own, besides the words themselves. */
export const PARTS = [
	{ part: 'names', path: '/names', label: m.part_names },
	{ part: 'pair', path: '/kinds/pair', label: m.part_pairs },
	{ part: 'idiom', path: '/kinds/idiom', label: m.part_idioms },
	{ part: 'proverb', path: '/kinds/proverb', label: m.part_proverbs },
	{ part: 'abbreviations', path: '/abbreviations', label: m.part_abbreviations }
] as const satisfies readonly (Place & { part: string })[];

/** The pages about the site and the work on it, at the foot of every page. */
export const SITE_PAGES: readonly Place[] = [
	{ path: '/about', label: m.navAbout },
	{ path: '/download', label: m.navDownload },
	{ path: '/changes', label: m.navChanges },
	{ path: '/suggestions', label: m.navSuggestions },
	{ path: '/contributors', label: m.navPeople },
	{ path: '/policy', label: m.policyTitle },
	{ path: '/terms', label: m.termsTitle },
	{ path: '/privacy', label: m.privacyTitle }
];
