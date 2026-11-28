<script lang="ts">
	// A browser that asks for one of the other languages is offered it, once, in
	// that language, and never taken there unasked. Asked in the browser, after
	// the page is in place, so the page itself is the same for every visitor,
	// crawlers included. Either answer is remembered, and then nothing is
	// offered again. The bichig site's bar holds it, beside the language
	// button it is about, so it covers nothing of the page.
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
	<!-- A chip, not a card. Its button says what the sentence would; the
	     sentence is its name. -->
	<aside class="offer" lang={offered} aria-label={m.offerText({}, { locale: offered })}>
		<a
			class="pill pill-solid"
			{href}
			hreflang={offered}
			data-sveltekit-reload
			onclick={() => remember(offered!)}
		>
			<Icon name="language" size={18} class="globe" />
			<span class="words">{m.offerSwitch({}, { locale: offered })}</span>
		</a>
		<button
			class="close"
			type="button"
			aria-label={m.offerDismiss({}, { locale: offered })}
			onclick={dismiss}
		>
			<Icon name="close" size={18} />
		</button>
	</aside>
{/if}

<style>
	/* It gives way before the bar's own controls: on the narrowest phones its
	   words end in an ellipsis rather than push them out of the window. */
	.offer {
		display: flex;
		flex: 0 1 auto;
		align-items: center;
		gap: 0.25rem;
		min-width: 0;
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

	.pill {
		flex: 0 1 auto;
		min-width: 0;
		gap: 0.5rem;
		min-height: 2.5rem;
		padding: 0.5rem 0.875rem;
		border-radius: 0.75rem;
		font-size: 0.9375rem;
		font-weight: 500;
	}

	.pill-solid:hover:not(:disabled) {
		background: color-mix(in srgb, var(--color-acc-fill) 82%, var(--color-paper));
		color: var(--color-on-acc);
	}

	.pill:focus-visible {
		outline-color: var(--color-on-bar);
		border-radius: 0.75rem;
	}

	.words {
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.close {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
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

	/* A phone: the words are what count. */
	@media (width < 30rem) {
		.pill {
			padding-inline: 0.75rem;
		}

		.pill :global(.globe) {
			display: none;
		}
	}

	/* The narrowest phones: its two words in two short lines, whole. */
	@media (width < 26rem) {
		.pill {
			padding: 0.25rem 0.625rem;
			font-size: 0.8125rem;
			line-height: 1.15;
			white-space: normal;
		}

		.words {
			overflow: visible;
		}

		.close {
			width: 2.25rem;
		}
	}
</style>
