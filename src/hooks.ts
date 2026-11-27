import type { Reroute } from '@sveltejs/kit/hooks';
import { baseLocale, delocalize, isUnlocalized, localeOfPath } from '#lib/shell/locale.ts';

/** Where nothing is, so that SvelteKit answers 404. */
const NOWHERE = '/__nowhere';

// `/en/w/5` is the route `/w/5`, in English (`locale.ts`). The files that are
// the same in every language have no address under a prefix.
export const reroute: Reroute = ({ url }) => {
	if (localeOfPath(url.pathname) === baseLocale) return;
	const path = delocalize(url.pathname);
	return isUnlocalized(path) ? NOWHERE : path;
};
