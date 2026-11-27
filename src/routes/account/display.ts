import { m } from '#lib/paraglide/messages.js';

/** The two ways a contributor can be shown, as the setup and the account page offer them. */
export const DISPLAY_OPTIONS = [
	{ value: 'named', label: m.account_displayNamed, hint: m.account_displayNamedHint },
	{ value: 'numbered', label: m.account_displayNumbered, hint: m.account_displayNumberedHint }
] as const;
