// Numbers read from an address or a form. One reading everywhere: digits only, from 1, no
// sign, no spaces and no leading zeros, so each number has one address.

import { error } from '@sveltejs/kit';

/** A whole number from 1, or null. */
export const positive = (value: unknown): number | null =>
	typeof value === 'string' && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;

/** A number in an address (`/w/12`), or a 404. */
export function numberParam(value: string | undefined): number {
	const n = positive(value);
	if (n === null) error(404, 'Not found');
	return n;
}

/** A number in the query, or null. */
export const numberQuery = (url: URL, name: string): number | null =>
	positive(url.searchParams.get(name));

/** A page number in the query: 1 when it is not given, null when it is not a number. */
export function pageParam(url: URL, name = 'page'): number | null {
	const value = url.searchParams.get(name);
	return value === null ? 1 : positive(value);
}
