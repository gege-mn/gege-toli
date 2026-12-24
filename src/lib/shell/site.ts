import { page } from '$app/state';
import { getLocale } from './locale.ts';

/**
 * The site's one address, for canonical links and what is shared: `ORIGIN`,
 * which the root layout gives every page, so that the sitemap, robots.txt, the
 * feed and the pages all say the same host.
 */
export const siteOrigin = (): string => (page.data as { origin?: string }).origin ?? '';

/** Where the code and the data live. */
export const REPOSITORY = 'https://github.com/gege-mn/gege-toli';

export const DATA_LICENCE = {
	name: 'CC BY 4.0',
	href: 'https://creativecommons.org/licenses/by/4.0/'
};
export const CODE_LICENCE = { name: 'MIT', href: `${REPOSITORY}/blob/main/LICENSE` };

const BY_NC_SA = {
	name: 'CC BY-NC-SA 3.0',
	href: 'https://creativecommons.org/licenses/by-nc-sa/3.0/'
};

/** Whose the meanings are: a set of their own, apart from the data. */
export const MEANINGS = {
	name: 'toli.query.mn',
	href: 'https://toli.query.mn/',
	licence: BY_NC_SA
};

/** Whose the counts of people by name are; the office's name is written in the page's letters. */
export const COUNTS = {
	href: 'https://www.1212.mn/',
	licence: DATA_LICENCE,
	locale: () => (getLocale() === 'en' ? ('en' as const) : ('mn-MN' as const))
};
