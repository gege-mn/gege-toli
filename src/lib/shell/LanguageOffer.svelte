<script lang="ts">
	// A browser that asks for one of the other languages is offered it, once, in that language, and
	// never taken there unasked. Asked in the browser, after the page is in place, so the page
	// itself is the same for every visitor, crawlers included. Either answer is remembered, and
	// then nothing is offered again. It stands at the head of the bichig site, beside the language
	// switch it is about, where there is room for it: nothing moves as it comes.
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
	<aside class="offer" lang={offered} aria-label={m.offerText({}, { locale: offered })}>
		<a {href} hreflang={offered} data-sveltekit-reload onclick={() => remember(offered!)}>
			{m.offerSwitch({}, { locale: offered })}
		</a>
		<button type="button" aria-label={m.offerDismiss({}, { locale: offered })} onclick={dismiss}>
			<Icon name="close" size={16} />
		</button>
	</aside>
{/if}

<style>
	.offer {
		display: flex;
		align-items: center;
		animation: come 0.25s var(--ease-reveal) both;
	}

	@keyframes come {
		from {
			opacity: 0;
		}
	}

	a {
		display: flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--color-acc);
		font-size: 0.9375rem;
		font-weight: 550;
		text-decoration: none;
		white-space: nowrap;
	}

	a:hover {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	button {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.75rem;
		color: var(--color-dim);
		cursor: pointer;
	}

	button:hover {
		color: var(--color-ink);
	}
</style>
