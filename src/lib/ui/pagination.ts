/**
 * The pages a pagination shows: the first, the last, and those around the
 * current one, with a gap (`null`) where pages are left out. Never more than
 * seven, so it fits a phone.
 */
export function pageItems(page: number, pages: number): (number | null)[] {
	if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
	const near =
		page <= 4
			? [2, 3, 4, 5]
			: page >= pages - 3
				? [pages - 4, pages - 3, pages - 2, pages - 1]
				: [page - 1, page, page + 1];
	return [
		1,
		...(near[0] > 2 ? [null] : []),
		...near,
		...(near[near.length - 1] < pages - 1 ? [null] : []),
		pages
	];
}
