import { error } from '@sveltejs/kit';
import { localeOfPath, localize } from '../../shell/locale.ts';

/** A number in an address (`/w/12`), or a 404. */
export function numberParam(value: string | undefined): number {
	const n = /^[1-9]\d{0,15}$/.test(value ?? '') ? Number(value) : NaN;
	if (!Number.isSafeInteger(n)) error(404, 'Not found');
	return n;
}

/** A number in the query, or null. */
export function numberQuery(url: URL, name: string): number | null {
	const value = url.searchParams.get(name) ?? '';
	return /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

/** A route in the language of the address the request came to. */
export const here = (url: URL, path: string) => localize(path, localeOfPath(url.pathname));
