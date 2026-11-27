import { error } from '@sveltejs/kit';
import { localeOfPath, localize } from '../../shell/locale.ts';
import { positive } from '../cache.ts';

/** A number in an address (`/w/12`), or a 404. */
export function numberParam(value: string | undefined): number {
	const n = positive(value);
	if (n === null) error(404, 'Not found');
	return n;
}

/** A number in the query, or null. */
export const numberQuery = (url: URL, name: string): number | null =>
	positive(url.searchParams.get(name));

/** A route in the language of the address the request came to. */
export const here = (url: URL, path: string) => localize(path, localeOfPath(url.pathname));
