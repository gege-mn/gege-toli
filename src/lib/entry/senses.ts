import type { Definition, Sense } from '#lib/definitions.ts';

/**
 * What an entry means, from all its definitions. Words the dictionary defines apart may share an
 * entry, and it gives some of them one sense: that sense stands once, with the examples and
 * phrases of both.
 */
export function sensesOf(definitions: readonly Definition[]): Sense[] {
	const senses = new Map<string, Sense>();
	for (const sense of definitions.flatMap((definition) => definition.senses)) {
		const key = sense.text && JSON.stringify([sense.text, sense.tags]);
		const same = key && senses.get(key);
		if (!same) {
			senses.set(key || `only phrases ${senses.size}`, sense);
			continue;
		}
		const examples = [...new Set([...(same.examples ?? []), ...(sense.examples ?? [])])];
		const phrases = new Map(
			[...(sense.phrases ?? []), ...(same.phrases ?? [])].map((phrase) => [phrase.text, phrase])
		);
		senses.set(key, {
			...same,
			...(examples.length > 0 && { examples }),
			...(phrases.size > 0 && { phrases: [...phrases.values()] })
		});
	}
	return [...senses.values()];
}
