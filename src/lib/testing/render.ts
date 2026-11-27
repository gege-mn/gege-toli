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
			params: {},
			status: page.status ?? 200,
			error: page.error ?? null,
			data: {},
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
