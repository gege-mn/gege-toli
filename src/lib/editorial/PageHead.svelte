<script lang="ts">
	// The head of an editorial page: its title and what it is for. On the bichig site the title's
	// Cyrillic stands beside it too, small, since this is where a visitor decides what to do.
	import type { Snippet } from 'svelte';
	import { isVertical, SPOKEN } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Message } from '#lib/ui/words.ts';

	type Props = { title: Message; lead?: Message; after?: Snippet };

	let { title, lead, after }: Props = $props();

	const vertical = isVertical();
</script>

<header class={['head', vertical ? 'v' : 'h']}>
	<h1><Text of={title} /></h1>
	{#if vertical}
		<p class="gloss" lang="mn-Cyrl" aria-hidden="true">{title({}, { locale: SPOKEN })}</p>
	{/if}
	{#if lead}<p class="lead"><Text of={lead} /></p>{/if}
	{@render after?.()}
</header>

<style>
	.head {
		display: flex;
		gap: 0.75rem;
	}

	h1,
	p {
		margin: 0;
	}

	.lead {
		color: var(--color-dim);
	}

	.h {
		flex-direction: column;
		max-width: 46rem;
	}

	.h h1 {
		font-size: var(--text-2xl);
		font-weight: 400;
		letter-spacing: -0.02em;
		line-height: var(--text-2xl--line-height);
	}

	.h .lead {
		font-size: var(--text-lg);
	}

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		max-height: 100%;
	}

	.v h1 {
		font-size: clamp(1.75rem, min(3.5vw, 5vh), 2.5rem);
		font-weight: 400;
	}

	.v h1 :global(.mongol) {
		--leading: 1.25;
		max-height: calc(100dvh - 4rem);
	}

	.v .lead {
		font-size: 1.125rem;
	}

	.v .lead :global(.mongol) {
		--leading: 1.6;
		max-height: calc(100dvh - 4rem);
	}

	.gloss {
		max-height: 100%;
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 500;
		line-height: 1.3;
		writing-mode: vertical-lr;
		white-space: nowrap;
	}
</style>
