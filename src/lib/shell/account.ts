import { ROLES, type Role, type SessionUser } from '#lib/session.ts';
import { getLocale, type Locale } from './locale.ts';

/** True when a person's role is `min` or above. */
export const atLeast = (role: Role, min: Role) => ROLES.indexOf(role) >= ROLES.indexOf(min);

/** How a person shown by number is named: the same in every language. */
export const numbered = (id: number) => `№ ${id}`;

/**
 * The name the account button shows: the given name in the page's own script,
 * or the next one written; none for a person shown by number or who has not
 * set a name yet.
 */
export function givenName(user: SessionUser, locale: Locale = getLocale()): string | undefined {
	const name = user.display === 'named' ? user.name : null;
	if (!name) return undefined;
	const order =
		locale === 'mn-Mong'
			? [name.bichig]
			: locale === 'mn-MN'
				? [name.cyrillic, name.latin]
				: [name.latin, name.cyrillic];
	return order.find((part) => part !== undefined)?.given;
}
