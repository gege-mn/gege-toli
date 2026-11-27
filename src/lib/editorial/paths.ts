/** A list's address with its query, leaving out what is empty and what is the default. */
export function listPath(
	route: string,
	query: Record<string, string | number | null | undefined>,
	defaults: Record<string, string> = { tab: 'open' }
): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value === null || value === undefined || value === '' || defaults[key] === String(value))
			continue;
		params.set(key, String(value));
	}
	const text = params.toString();
	return route + (text ? `?${text}` : '');
}
