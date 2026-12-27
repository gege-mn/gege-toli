import { m } from '#lib/paraglide/messages.js';

/** The two ways a contributor can be shown, as the setup and the account page offer them. */
export const DISPLAY_OPTIONS = [
	{ value: 'named', label: m.account_displayNamed },
	{ value: 'numbered', label: m.account_displayNumbered }
] as const;
