<script lang="ts">
	// The switch between the three languages: a short code on its button, the
	// same in every language, and each language's full name as what a screen
	// reader says. Its entries are real links to the same page in each
	// language, loaded in full, since the language changes the whole page and
	// its mode; choosing one remembers it.
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import { place } from '#lib/ui/popover.ts';
	import { spoken } from '#lib/ui/words.ts';
	import {
		delocalize,
		getLocale,
		isBichig,
		isVertical,
		locales,
		localize,
		remember,
		SHORT
	} from './locale.ts';

	const id = $props.id();
	const current = getLocale();
	const vertical = isVertical(current);
	let button = $state<HTMLButtonElement>();

	const here = $derived(delocalize(page.url.pathname) + page.url.search);
</script>

<button
	bind:this={button}
	class={['open', vertical && 'upright']}
	type="button"
	popovertarget="{id}-menu"
	aria-label="{spoken(m.language)}: {isBichig(current) ? spoken(m.scriptName) : m.languageName()}"
>
	<Icon name="language" size={18} />
	<span class={[isBichig(current) && 'mongol', 'code']} aria-hidden="true">{SHORT[current]}</span>
</button>

<div id="{id}-menu" class="menu" popover ontoggle={(event) => place(event, button, vertical)}>
	<ul>
		{#each locales as locale (locale)}
			<li>
				<a
					href={localize(here, locale)}
					hreflang={locale}
					aria-current={locale === current ? 'true' : undefined}
					aria-label={isBichig(locale) ? spoken(m.scriptName) : undefined}
					data-sveltekit-reload
					onclick={() => remember(locale)}
				>
					<span class={['code', isBichig(locale) && 'mongol']} aria-hidden="true">
						{SHORT[locale]}
					</span>
					<span class="name" lang={locale}>{m.languageName({}, { locale })}</span>
					{#if locale === current}<Icon name="done" size={16} />{/if}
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
		justify-content: center;
		gap: 0.4375rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--color-hairline);
		border-radius: 999px;
		color: var(--color-ink);
		font: inherit;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.02em;
		cursor: pointer;
		transition:
			border-color 0.18s,
			color 0.18s;
	}

	.open:hover {
		border-color: var(--color-acc);
		color: var(--color-acc);
	}

	.open:focus-visible {
		border-radius: 999px;
	}

	.upright {
		flex-direction: column;
		gap: 0.375rem;
		padding: 0.625rem 0;
		border-radius: 1.375rem;
	}

	.upright:focus-visible {
		border-radius: 1.375rem;
	}

	.upright .code {
		--leading: 1.2;
		font-size: 1rem;
		font-weight: 400;
		letter-spacing: 0;
	}

	.menu {
		position: fixed;
		inset: auto;
		min-width: 12rem;
		margin: 0;
		padding: 0.375rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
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
		gap: 0.75rem;
		min-height: 2.75rem;
		padding: 0.375rem 0.75rem;
		border-radius: var(--radius-sm);
		color: inherit;
		font-size: 0.9375rem;
		text-decoration: none;
		white-space: nowrap;
	}

	a:hover {
		background: var(--color-wash);
	}

	a:focus-visible {
		border-radius: var(--radius-sm);
	}

	a[aria-current] {
		color: var(--color-acc);
	}

	a .code {
		display: inline-grid;
		place-items: center;
		width: 2rem;
		color: var(--color-dim);
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	a .code.mongol {
		--leading: 1.2;
		font-size: 1rem;
		font-weight: 400;
	}

	.name {
		flex: 1;
	}

	/* The bichig name stands in its column, as it is written. */
	.name[lang='mn-Mong'] {
		writing-mode: vertical-lr;
		font-family: var(--font-mongol);
		font-size: 1rem;
		line-height: 1.3;
		max-height: 6.5rem;
	}
</style>
