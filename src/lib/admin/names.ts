import { fullName, type Contributor } from '#lib/contributors.ts';
import { getLocale, type Locale } from '#lib/shell/locale.ts';
import { numbered } from '#lib/shell/account.ts';

type Name = Contributor['name'] | null | undefined;

/**
 * How the admin pages write a person: their full name in the page's own
 * script, or the next one they wrote; across, a name written only in bichig
 * is given as bichig. `spoken` is what a screen reader is given.
 */
export function nameOf(
	name: Name,
	id: number,
	locale: Locale = getLocale()
): { across: string | null; bichig: string | null; spoken: string } {
	const cyrillic = name?.cyrillic && fullName(name.cyrillic);
	const latin = name?.latin && fullName(name.latin);
	const bichig = name?.bichig ? fullName(name.bichig) : null;
	const spoken = (locale === 'en' ? (latin ?? cyrillic) : (cyrillic ?? latin)) ?? numbered(id);
	if (locale === 'mn-Mong') return { across: null, bichig, spoken };
	const across = (locale === 'en' ? (latin ?? cyrillic) : (cyrillic ?? latin)) ?? null;
	return { across, bichig: across ? null : bichig, spoken };
}
