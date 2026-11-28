import { m } from '#lib/paraglide/messages.js';
import type { Message } from '#lib/ui/words.ts';

/** The pages about the site and its rules, linked from every footer. */
export const LEGAL: readonly { path: string; label: Message }[] = [
	{ path: '/about', label: m.navAbout },
	{ path: '/policy', label: m.policyTitle },
	{ path: '/terms', label: m.termsTitle },
	{ path: '/privacy', label: m.privacyTitle }
];
