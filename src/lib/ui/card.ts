/** The site's share card, 1200 x 630 PNG, drawn by scripts/pictures.ts. A new drawing takes a new name. */
export const CARD = '/og/toli-4.png';

/**
 * The share card of one entry (src/lib/server/card/). Its address changes with the entry, since
 * whoever shows a shared link keeps the picture by its address.
 */
export const wordCard = (id: number, updatedAt: string) =>
	`/og/w/${id}.png?v=${Date.parse(updatedAt).toString(36)}`;
