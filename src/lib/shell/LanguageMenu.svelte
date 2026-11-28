<script lang="ts">
	// The switch between the three languages: a short code on its button, the
	// same in every language (ᠮᠣ, MN, EN), and each language's full name as
	// what a screen reader says. Its entries are real links to the same page in
	// each language, loaded in full, since the language changes the whole page
	// and its mode; choosing one remembers it.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { spoken } from '#lib/ui/words.ts';
	import {
		delocalize,
		getLocale,
		isBichig,
		isVertical,
		locales,
		localize,
		remember,
		SHORT,
		type Locale
	} from './locale.ts';

	const id = $props.id();
	const current = getLocale();
	const vertical = isVertical(current);

	const here = $derived(delocalize(page.url.pathname) + page.url.search);
	// Bichig is named in Cyrillic, which screen readers voice; no tooltip over it.
	const named = (locale: Locale) =>
		isBichig(locale) ? spoken(m.scriptName) : m.languageName({}, { locale });
</script>

<button
	class={['open', vertical && 'upright']}
	type="button"
	popovertarget="{id}-menu"
	aria-label="{spoken(m.language)}: {named(current)}"
>
	<Icon name="language" size={18} class="globe" />
	<span class={[isBichig(current) && 'mongol']} aria-hidden="true">{SHORT[current]}</span>
</button>

<div id="{id}-menu" class="menu" popover>
	<ul>
		{#each locales as locale (locale)}
			<li>
				<a
					href={localize(here, locale)}
					hreflang={locale}
					lang={isBichig(locale) ? 'mn-Cyrl' : locale}
					aria-current={locale === current ? 'true' : undefined}
					aria-label={named(locale)}
					title={isBichig(locale) || vertical ? undefined : named(locale)}
					data-sveltekit-reload
					onclick={() => remember(locale)}
				>
					<span
						class={[isBichig(locale) && 'mongol']}
						lang={isBichig(locale) ? 'mn-Mong' : undefined}
						aria-hidden="true"
					>
						{SHORT[locale]}
					</span>
					{#if locale === current}<Icon name="done" size={18} />{/if}
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	.open {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.875rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-ink);
		font-size: 0.875rem;
		font-weight: 500;
		white-space: nowrap;
		cursor: pointer;
		transition: border-color 0.18s;
	}

	.open:hover {
		border-color: var(--color-ink);
	}

	.open:focus-visible {
		border-radius: 999px;
	}

	/* The code stands in its column, beside the globe. */
	.upright {
		padding-block: 0.5rem;
		white-space: normal;
	}

	.upright .mongol {
		--leading: 1.3;
		max-height: 2.875rem;
		font-size: 0.875rem;
	}

	/* Hung under the bar at the right, where the button is in every mode. */
	.menu {
		position: fixed;
		inset-block: calc(var(--bar) - 0.25rem) auto;
		inset-inline: auto max(var(--space), env(safe-area-inset-right, 0px));
		min-width: 8rem;
		margin: 0;
		padding: 0.375rem;
		border: 1px solid var(--color-hairline);
		border-radius: 1rem;
		background: var(--color-paper);
		color: var(--color-ink);
	}

	ul {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.625rem;
		color: inherit;
		font-size: 0.9375rem;
		text-decoration: none;
		white-space: nowrap;
	}

	a:hover {
		background: var(--color-wash);
	}

	a:focus-visible {
		border-radius: 0.625rem;
	}

	a[aria-current] {
		color: var(--color-acc);
		font-weight: 600;
	}

	a .mongol {
		--leading: 1.4;
		max-height: 6rem;
		font-size: 1rem;
		font-weight: 400;
	}

	/* Room for the offer beside it on the narrowest phones; the code says it. */
	@media (width < 26rem) {
		:global(header:has(.offer)) .open :global(.globe) {
			display: none;
		}
	}
</style>
