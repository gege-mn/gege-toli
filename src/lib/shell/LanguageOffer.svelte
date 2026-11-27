<script lang="ts">
	// A browser that asks for one of the other languages is offered it, once, in
	// that language, and never taken there unasked. Asked in the browser, after
	// the page is in place, so the page itself is the same for every visitor,
	// crawlers included. Either answer is remembered, and then nothing is
	// offered again. Shown on bichig pages only.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Icon from '#lib/ui/Icon.svelte';
	import {
		baseLocale,
		delocalize,
		isUnlocalized,
		localize,
		preferred,
		remember,
		remembered,
		type Locale
	} from './locale.ts';

	let offered = $state<Locale>();

	onMount(() => {
		try {
			if (remembered()) return;
		} catch {
			return;
		}
		offered = preferred(navigator.languages ?? [navigator.language]);
	});

	const href = $derived.by(() => {
		const path = delocalize(page.url.pathname);
		if (!offered || isUnlocalized(path)) return undefined;
		return localize(path + page.url.search, offered);
	});

	function dismiss() {
		remember(baseLocale);
		offered = undefined;
	}
</script>

{#if offered && href}
	<!-- A chip, not a card: over the page, it covers as little as it can. -->
	<aside class="offer" lang={offered} aria-label={m.offerText({}, { locale: offered })}>
		<a
			class="take"
			{href}
			hreflang={offered}
			data-sveltekit-reload
			onclick={() => remember(offered!)}
		>
			<Icon name="language" size={18} />
			{m.offerSwitch({}, { locale: offered })}
		</a>
		<button
			class="close"
			type="button"
			aria-label={m.offerDismiss({}, { locale: offered })}
			title={m.offerDismiss({}, { locale: offered })}
			onclick={dismiss}
		>
			<Icon name="close" size={18} />
		</button>
	</aside>
{/if}

<style>
	.offer {
		position: fixed;
		top: max(0.75rem, env(safe-area-inset-top, 0px));
		right: max(0.75rem, env(safe-area-inset-right, 0px));
		z-index: 40;
		display: flex;
		align-items: center;
		gap: 0.25rem;
		max-width: calc(100vw - var(--rail) - 1.5rem);
		padding: 0.3125rem;
		border-radius: 1rem;
		background: var(--color-bar);
		color: var(--color-on-bar);
		font-family: var(--font-sans);
		font-size: 0.9375rem;
		line-height: 1.4;
		animation: rise 0.25s var(--ease-reveal) both;
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 -0.5rem;
		}
	}

	.take {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.75rem;
		background: var(--color-acc-fill);
		color: var(--color-on-acc);
		font-weight: 500;
		text-decoration: none;
	}

	.take:hover {
		background: color-mix(in srgb, var(--color-acc-fill) 82%, var(--color-paper));
	}

	.take:focus-visible {
		outline-color: var(--color-on-bar);
		border-radius: 0.75rem;
	}

	.close {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 0.75rem;
		color: color-mix(in srgb, var(--color-on-bar) 65%, transparent);
		cursor: pointer;
	}

	.close:hover {
		background: color-mix(in srgb, var(--color-on-bar) 12%, transparent);
		color: var(--color-on-bar);
	}

	.close:focus-visible {
		outline-color: var(--color-on-bar);
		border-radius: 0.75rem;
	}
</style>
