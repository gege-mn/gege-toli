// A person's name in bichig, from the Cyrillic they type. The dictionary has over a hundred thousand
// names of people, nearly every one with a single spelling, so it is asked first. What it lacks the
// converter guesses, and of names it guesses most wrong, which whoever reads it has to be told.

import { NAME_PART } from '#lib/contributors.ts';
import type { Suggestion } from '#lib/server/suggest.ts';

export interface Reading {
	script: string;
	/** The dictionary has the name so; else it is a guess. */
	known: boolean;
}

/** A name as it is compared: one space, the common hyphen, no capitals. */
const plain = (name: string) =>
	name
		.normalize('NFC')
		.replace(/[\u2010\u2011]/g, '-')
		.replace(/\s*-\s*/g, '-')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();

/** How the dictionary spells a person's name, the commonest first. */
export function spellingsIn(items: readonly Suggestion[], name: string): string[] {
	const same = items.filter(
		(item) => item.names?.includes('person') && plain(item.cyrillic) === plain(name)
	);
	return [...new Set(same.map((item) => item.bichig))];
}

/** A name part in bichig is one word; what cannot be one is no reading of it. */
const fits = (script: string) => NAME_PART.bichig.test(script);

/** How a name typed in Cyrillic may be written, the likeliest first; none of an empty one. */
export async function readingsOf(cyrillic: string, signal?: AbortSignal): Promise<Reading[]> {
	const name = plain(cyrillic);
	if (name === '') return [];
	try {
		const answer = await fetch(`/api/suggest?q=${encodeURIComponent(name)}`, { signal });
		if (answer.ok) {
			const { items } = await answer.json<{ items: Suggestion[] }>();
			const known = spellingsIn(items, name).filter(fits);
			if (known.length > 0) return known.map((script) => ({ script, known: true }));
		}
	} catch (error) {
		// Without the network a guess is still something to begin from.
		if (signal?.aborted) throw error;
	}
	const { draftFromCyrillic } = await import('#lib/bichig/draft.ts');
	return draftFromCyrillic(name)
		.filter((draft) => fits(draft.script))
		.map((draft) => ({ script: draft.script, known: false }));
}
