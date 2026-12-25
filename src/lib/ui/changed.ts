import { dayOf } from '#lib/day.ts';
import type { FieldChange } from '#lib/diff.ts';
import { m } from '#lib/paraglide/messages.js';
import type { Lies } from '#lib/within.ts';
import type { Review } from '#lib/words.ts';
import { FIELD_LABEL, type EntryField } from './events.ts';
import type { Message } from './words.ts';

export interface Spelled {
	bichig: string;
	roman: string;
}
export type Held = Spelled | Review | Lies | string | number | boolean;

/** One thing said of an entry: what it is called, what was and what is. */
export interface Line {
	key: string;
	field: EntryField;
	label: Message;
	was: readonly Held[];
	now: readonly Held[];
}

/** What is said of a field where its name alone would not say what was done to it. */
const DONE: Partial<Record<EntryField, Partial<Record<'changed' | 'added' | 'removed', Message>>>> =
	{
		bichig: { changed: m.history_bichigChanged },
		roman: { changed: m.history_romanChanged },
		cyrillic: {
			changed: m.history_cyrillicChanged,
			added: m.history_cyrillicAdded,
			removed: m.history_cyrillicRemoved
		},
		misspellings: {
			added: m.history_misspellingsAdded,
			removed: m.history_misspellingsRemoved
		}
	};

const held = (value: unknown): Held[] =>
	value === undefined ? [] : Array.isArray(value) ? (value as Held[]) : [value as Held];

/** A change's two sides; misspellings are given as what came and what went. */
function sides(change: FieldChange): { was: Held[]; now: Held[] } {
	if (change.field === 'misspellings') return { was: change.removed, now: change.added };
	return { was: held(change.from), now: held(change.to) };
}

const isKept = (change: FieldChange) => change.field !== 'lang';

/** An entry's state, given as the changes that make it from nothing: each field it has. */
export const stateLines = (state: readonly FieldChange[]): Line[] =>
	state.filter(isKept).map((change) => {
		const { field } = change;
		return { key: field, field, label: FIELD_LABEL[field], was: [], now: sides(change).now };
	});

/** Whether a check is the change's own: by the same person on the same day. */
const isOwn = (review: Review, by: { id: number; at: string }) =>
	review.by === by.id && review.date === dayOf(by.at);

/**
 * What a change did, line by line. The review that comes with it is said only where nothing else
 * is: whose it is and when is read of the change itself.
 */
export function changeLines(
	changes: readonly FieldChange[],
	by?: { id: number; at: string }
): Line[] {
	const kept = changes.filter(isKept);
	return kept.flatMap((change): Line[] => {
		const { field } = change;
		const { was, now } = sides(change);
		const line = (label: Message, parts: Partial<Line> = {}): Line => ({
			key: field,
			field,
			label,
			was,
			now,
			...parts
		});

		if (change.field === 'reviews') {
			const added = change.added.filter((review) => !by || !isOwn(review, by));
			const { removed } = change;
			const said = [
				line(m.history_reviewed, { key: 'reviews+', was: [], now: added }),
				line(m.history_reviewRemoved, { key: 'reviews-', was: [], now: removed })
			].filter((one) => one.now.length > 0);
			if (said.length > 0 || kept.length > 1) return said;
			return [line(m.history_checked, { was: [], now: [] })];
		}
		if (field === 'unstableN')
			return [line(FIELD_LABEL[field], { was: [], now: [now[0] === true] })];

		const done = DONE[field];
		if ('added' in change && done?.added && done.removed) {
			const { added, removed } = change as { added: Held[]; removed: Held[] };
			if (added.length > 0 || removed.length > 0)
				return [
					line(done.added, { key: `${field}+`, was: [], now: added }),
					line(done.removed, { key: `${field}-`, was: removed, now: [] })
				].filter((one) => one.was.length + one.now.length > 0);
		}
		return [line((was.length > 0 && done?.changed) || FIELD_LABEL[field])];
	});
}
