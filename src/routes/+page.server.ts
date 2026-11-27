import { counts } from '#lib/server/entries.ts';
import { recentWordChanges } from '#lib/server/events.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { summary, type EntrySummary } from '#lib/ui/entry.ts';
import type { Word } from '#lib/words.ts';
import type { PageServerLoad } from './$types';

/** How many of the latest changes the home page shows. */
const RECENT = 5;

interface RecentChange {
	event: number;
	at: string;
	type: 'word.create' | 'word.edit' | 'word.split';
	entry: EntrySummary;
}

export const load: PageServerLoad = async (event) => {
	const db = bindings(event).DB;
	const [all, recent] = await Promise.all([counts(db), recentWordChanges(db, { limit: RECENT })]);
	publicPage(event, 60);
	return {
		counts: {
			total: all.total,
			ruled: all.ruled,
			proposed: all.proposed,
			unreviewed: all.unreviewed,
			rejected: all.rejected
		},
		recent: recent.items.map((e): RecentChange => ({
			event: e.id,
			at: e.at,
			type: e.type as RecentChange['type'],
			entry: summary((e.data as { doc: Word }).doc)
		}))
	};
};
