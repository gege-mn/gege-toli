/** A spelling cut where it parts from another: what both share before, what differs, what both share after. */
export type Parts = readonly [before: string, differs: string, after: string];

/**
 * Where `wrong` departs from `right`, by code point: the longest shared start
 * and end, and between them the letters that differ (empty where `wrong`
 * only lacks a letter `right` has).
 */
export function differs(wrong: string, right: string): Parts {
	const a = Array.from(wrong);
	const b = Array.from(right);
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) start++;
	let end = 0;
	while (
		end < a.length - start &&
		end < b.length - start &&
		a[a.length - 1 - end] === b[b.length - 1 - end]
	)
		end++;
	return [
		a.slice(0, start).join(''),
		a.slice(start, a.length - end).join(''),
		a.slice(a.length - end).join('')
	];
}

const SEEN = /[^\u180A-\u180F\u200B-\u200D\u202F]/u;

/**
 * The same cut, widened in a spelling in the script to the letters drawn on
 * either side wherever what differs is only an invisible character (a
 * variation selector, a vowel separator) or nothing: those change the shape
 * of their neighbours, which are what the eye sees as different.
 */
export function widen([before, differs, after]: Parts): Parts {
	if (SEEN.test(differs)) return [before, differs, after];
	const a = Array.from(before);
	const z = Array.from(after);
	// The last letter drawn before, with whatever invisible ones follow it.
	let cut = a.length;
	while (cut > 0 && !SEEN.test(a[cut - 1])) cut--;
	if (cut > 0) cut--;
	// The first letter drawn after, with whatever invisible ones lead to it.
	let take = 0;
	while (take < z.length && !SEEN.test(z[take])) take++;
	if (take < z.length) take++;
	return [
		a.slice(0, cut).join(''),
		a.slice(cut).join('') + differs + z.slice(0, take).join(''),
		z.slice(take).join('')
	];
}
