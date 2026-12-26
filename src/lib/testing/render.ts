// Renders a component as the server would, in a language, with the page the
// shell reads from `$app/state`. For tests only.

import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { overwriteGetLocale, type Locale } from '#lib/paraglide/runtime.js';
import { localize } from '#lib/shell/locale.ts';

export interface PageState {
	path: string;
	routeId: string | null;
	status: number;
	error: { message: string } | null;
	params: Record<string, string>;
	/** The root layout's data; `origin` is the site's address. */
	data: Record<string, unknown>;
}

/** Makes the page's language `locale`, as a request to one of its addresses would. */
export const inLocale = (locale: Locale) => overwriteGetLocale(() => locale);

export function renderIn<Props extends Record<string, unknown>>(
	locale: Locale,
	component: Component<Props>,
	props: Props,
	page: Partial<PageState> = {}
) {
	inLocale(locale);
	const path = page.path ?? '/';
	const url = new URL('https://toli.gege.mn' + localize(path, locale));
	const request = {
		page: {
			url,
			route: { id: page.routeId === undefined ? '/' : page.routeId },
			params: page.params ?? {},
			status: page.status ?? 200,
			error: page.error ?? null,
			data: { origin: 'https://toli.gege.mn', ...page.data },
			form: null,
			state: {}
		}
	};
	const { head, body } = render(component as Component<Record<string, unknown>>, {
		props,
		context: new Map([['__request__', request]])
	});
	// Without the markers Svelte leaves for hydration, it reads as a page does.
	const bare = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '');
	return { head: bare(head), body: bare(body) };
}

/** A snippet of fixed markup, for a component's `children`. */
export const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

/**
 * The invisible characters of rendered HTML outside the bichig that carries
 * them (MVS and FVS belong in a spelling, inside a `.mongol` span); NNBSP, ZWJ,
 * ZWNJ and ZWSP belong nowhere. Empty when the page is clean.
 */
export function strayInvisibles(html: string): string[] {
	const outside = html.replace(/<span class="[^"]*\bmongol\b[^"]*"[^>]*>[^<]*<\/span>/g, '');
	const found = [
		...outside.matchAll(/[\u180A-\u180F]/gu),
		...html.matchAll(/[\u200B-\u200D\u202F]/gu)
	];
	return found.map((m) => `U+${m[0].codePointAt(0)?.toString(16).toUpperCase()} at ${m.index}`);
}

/** What it says, without the soft hyphens at which a Cyrillic word may go on in the next line. */
export const unhyphenated = (html: string) => html.replaceAll('\u00AD', '');

/** Characters a page never carries as themselves; it writes them as references. */
export const RAW_INVISIBLE = /[\u180A-\u180F\u200B-\u200F\u202F\u2060-\u206F\uFEFF]/u;

/** The levels of the headings in rendered HTML, in order: `[1, 2, 2, 3]`. */
const headingLevels = (html: string) =>
	[...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));

/** The first heading that skips a level (an h3 straight after an h1), or null when none does. */
export function skippedHeading(html: string): string | null {
	const levels = headingLevels(html);
	for (let i = 1; i < levels.length; i++) {
		if (levels[i] > levels[i - 1] + 1) return `h${levels[i - 1]} then h${levels[i]}`;
	}
	return levels.length > 0 && levels[0] !== 1 ? `starts at h${levels[0]}` : null;
}
