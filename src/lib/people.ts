// How the public pages name a contributor: by the name they gave, in the
// page's script where they gave one, or by their number if they chose that.

import { romanize } from './bichig/roman.ts';
import { fullName, type Contributor, type Script } from './contributors.ts';
import type { Role, SessionUser } from './session.ts';

export type FullName = NonNullable<Contributor['name']>;

/** How a person shown by number is named: the same in every language. */
export const numbered = (id: number) => `№ ${id}`;

/** The order of scripts a name is looked for in, by the page's language. */
export const SCRIPT_ORDER: Readonly<Record<string, readonly Script[]>> = {
	'mn-Mong': ['bichig', 'cyrillic', 'latin'],
	'mn-MN': ['cyrillic', 'latin', 'bichig'],
	en: ['latin', 'cyrillic', 'bichig']
};

export interface ShownName {
	script: Script;
	text: string;
}

/** The full name to show on a page in `locale`: its own script first, then the others. */
export function shownName(name: FullName, locale: string): ShownName {
	for (const script of SCRIPT_ORDER[locale] ?? SCRIPT_ORDER.en) {
		const parts = name[script];
		if (parts) return { script, text: fullName(parts) };
	}
	return { script: 'bichig', text: fullName(name.bichig) };
}

/**
 * The name the account button shows: the given name in the page's own script, or the next
 * one written across; none for a person shown by number or who has not set a name yet.
 */
export function givenName(user: SessionUser, locale: string): string | undefined {
	const name = user.display === 'named' ? user.name : null;
	if (!name) return undefined;
	// Across, the bar has no room for a name standing in bichig.
	const scripts = (SCRIPT_ORDER[locale] ?? SCRIPT_ORDER.en).filter(
		(script) => (script === 'bichig') === (locale === 'mn-Mong')
	);
	return scripts.map((script) => name[script]).find((part) => part !== undefined)?.given;
}

/**
 * What a screen reader says for a name, which few voice in the script: the
 * Cyrillic, the Latin, or the bichig read out in romanization.
 */
export function spokenName(name: FullName, id: number): string {
	if (name.cyrillic) return fullName(name.cyrillic);
	if (name.latin) return fullName(name.latin);
	const roman = fullName(name.bichig)
		.split(' ')
		.map((word) => romanize(word));
	return roman.every((word) => word !== null) ? roman.join(' ') : numbered(id);
}

/** A contributor as their public pages show them. */
export interface Profile {
	id: number;
	/** Null for someone shown by their number, or without a name yet. */
	name: FullName | null;
	/** Only for someone shown by name. */
	role?: Role;
	/** The day they joined, YYYY-MM-DD; only for someone shown by name. */
	joined?: string;
}
