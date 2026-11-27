import { allowed } from '#lib/server/editorial/page-guard.ts';
import {
	awaitingSecondFor,
	needsSplitEntries,
	peopleOf,
	queueCounts,
	suggestionsIn
} from '#lib/server/editorial/pages.ts';
import { numberQuery } from '#lib/server/editorial/params.ts';
import { bindings } from '#lib/server/platform.ts';
import { can } from '#lib/server/policy.ts';
import type { PageServerLoad } from './$types';

const PAGE_SIZE = 30;
const TABS = ['open', 'proposed', 'pending', 'split'] as const;
type Tab = (typeof TABS)[number];

export const load: PageServerLoad = async (event) => {
	const user = allowed(event, 'see-queue');
	const raw = event.url.searchParams.get('tab');
	const tab: Tab = (TABS as readonly string[]).includes(raw ?? '') ? (raw as Tab) : 'open';
	const before = numberQuery(event.url, 'before');
	const db = bindings(event).DB;
	const options = { before, limit: PAGE_SIZE };
	const counts = await queueCounts(db, user.id);
	// Editors decide and split; a reviewer sees the same queue and does their part of it.
	const editor = can({ ...user, passkeyFresh: true }, 'decide');
	if (tab === 'split') {
		const entries = await needsSplitEntries(db, options);
		return {
			tab,
			before,
			counts,
			editor,
			items: [],
			entries: entries.items,
			next: entries.next,
			people: {}
		};
	}
	const list =
		tab === 'pending'
			? await awaitingSecondFor(db, user.id, options)
			: await suggestionsIn(db, tab, {}, options);
	return {
		tab,
		before,
		counts,
		editor,
		items: list.items,
		entries: [],
		next: list.next,
		people: await peopleOf(db, list.items)
	};
};
