import { about } from './about.ts';
import { policy } from './policy.ts';
import { privacy } from './privacy.ts';
import { reasonsMarkdown } from './reasons.ts';
import { terms } from './terms.ts';

/** The texts the bichig site reads in the script. */
export const BICHIG_PAGES = ['about', 'policy', 'terms', 'privacy'] as const;
export type BichigPage = (typeof BICHIG_PAGES)[number];

const CYRILLIC = { about, policy, terms, privacy };

/**
 * The Cyrillic a page's bichig is drafted from: its Markdown with the policy's
 * reasons filled in, and `{words}` (the live count) left for the page.
 */
export const bichigSource = (name: BichigPage) =>
	CYRILLIC[name]['mn-MN'].body.replace('{reasons}', () => reasonsMarkdown('mn-MN'));

/** What stays Cyrillic in the bichig: abbreviations, which are Cyrillic whatever script the page is in. */
export const KEEP_CYRILLIC: Partial<Record<BichigPage, readonly string[]>> = {
	about: ['ХХК, НӨАТ'],
	terms: ['ХХК'],
	privacy: ['ХХК']
};
