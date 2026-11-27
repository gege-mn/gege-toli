import { page } from '$app/state';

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
