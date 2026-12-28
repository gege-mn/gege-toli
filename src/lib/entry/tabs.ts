// The tabs of a word's page and where each one is.

import { listPath } from '#lib/editorial/paths.ts';

/**
 * What the page of a word is open at: what it means, which is the page's own address; its set
 * phrases; how it is written; or what has been done to it, which has a page beside it.
 */
export type Tab = 'meanings' | 'phrases' | 'spelling' | 'history';

/** The tab an address of a word's page is open at; one that is no tab is the first. */
export function tabOf(url: { searchParams: Pick<URLSearchParams, 'get'> }): Tab {
	const asked = url.searchParams.get('tab');
	return asked === 'phrases' || asked === 'spelling' ? asked : 'meanings';
}

/** Where a tab of an entry is, its phrases narrowed one way (`of`) and searched (`q`). */
export const tabPath = (id: number, tab: Tab, query: { of?: string | null; q?: string } = {}) =>
	tab === 'history'
		? `/w/${id}/history`
		: listPath(`/w/${id}`, { tab, ...query }, { tab: 'meanings' });
