import { counts, recentlyRuled } from '#lib/server/entries.ts';
import { recentWordChanges } from '#lib/server/events.ts';
import { publicPage } from '#lib/server/cache.ts';
import { bindings } from '#lib/server/platform.ts';
import { summary, type EntrySummary } from '#lib/ui/entry.ts';
import type { Word } from '#lib/words.ts';
import type { PageServerLoad } from './$types';

/** How many of the latest changes the home page shows. */
const RECENT = 4;
/** How many of the words ruled last it shows. */
const RULED = 6;

interface RecentChange {
	event: number;
	at: string;
	type: 'word.create' | 'word.edit' | 'word.split';
	entry: EntrySummary;
}

export const load: PageServerLoad = async (event) => {
	const db = bindings(event).DB;
	const [all, recent, ruled] = await Promise.all([
		counts(db),
		recentWordChanges(db, { limit: RECENT }),
		recentlyRuled(db, RULED)
	]);
	publicPage(event, 60);
	return {
		// The words the dictionary holds (rejected entries are not words of it), and how far
		// they are reviewed: the three add up to the first.
		counts: {
			words: all.words,
			ruled: all.ruled,
			proposed: all.proposed,
			unreviewed: all.unreviewed
		},
		recent: recent.items.map((e): RecentChange => ({
			event: e.id,
			at: e.at,
			type: e.type as RecentChange['type'],
			entry: summary((e.data as { doc: Word }).doc)
		})),
		ruled: ruled.map((e) => ({ entry: summary(e.word), date: e.word.review?.date ?? '' }))
	};
};
