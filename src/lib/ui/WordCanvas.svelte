<script lang="ts">
	// On the bichig site, the word a page is about, standing on the dotted
	// canvas as tall as the column, as the entry's own page has it: as large as
	// the canvas's height and width allow, its Cyrillic under it, or on a phone
	// lying beside it. A page about no word stands its own words there instead.
	import type { Snippet } from 'svelte';
	import Bichig from './Bichig.svelte';
	import { fitted } from './fitted.svelte.ts';

	type Props = {
		word?: { bichig: string; cyrillic: readonly string[] };
		/** Where the word leads. */
		href?: string;
		/** Its tag: a heading where the word is the page's. */
		as?: 'h1' | 'p';
		/** What the link does, read out after the word. */
		action?: Snippet;
		/** What stands on it when there is no word. */
		children?: Snippet;
		class?: string;
	};

	let { word, href, as = 'p', action, children, class: className }: Props = $props();

	const fit = fitted(() => (word ? [word.bichig] : []));
</script>

<div class={['canvas-of-word', 'dotted', className]} style:--length={fit.length}>
	{#if word}
		<svelte:element this={as} class="script">
			<svelte:element this={href ? 'a' : 'span'} class="link" {href}>
				<Bichig text={word.bichig} twin={word.cyrillic[0]} size="1em" />
				{#if action}<span class="vh">{@render action()}</span>{/if}
			</svelte:element>
		</svelte:element>
		<p class="cyrillic" lang="mn-Cyrl" aria-hidden={as === 'h1' || href ? 'true' : undefined}>
			{word.cyrillic.join(', ')}
		</p>
	{:else}
		{@render children?.()}
	{/if}
</div>

<style>
	.canvas-of-word {
		/* Inside the canvas's own edges, over the Cyrillic. */
		--down: calc(var(--room) - 7.25rem);
		--across: clamp(4rem, 12vw, 11rem);
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1.25rem;
		min-width: calc(var(--across) + 3rem);
		height: 100%;
		max-height: var(--room);
		padding: 1.5rem;
		color: var(--color-ink);
	}

	.script,
	.cyrillic {
		margin: 0;
	}

	.script {
		--leading: 1.35;
		display: flex;
		/* The face's spine over the middle of the Cyrillic. */
		translate: calc(-1 * var(--vui-spine)) 0;
		font-size: clamp(
			1rem,
			min(calc(var(--down) / var(--length)), calc(var(--across) / 1.35)),
			8rem
		);
		font-weight: 400;
		white-space: nowrap;
	}

	.script :global(.mongol) {
		max-height: none;
	}

	.link {
		color: inherit;
		text-decoration: none;
	}

	a.link {
		border-radius: 1rem;
		transition: color 0.15s;
	}

	a.link:hover {
		color: var(--color-acc);
	}

	.cyrillic {
		max-width: 18rem;
		font-size: 1.25rem;
		font-weight: 600;
		letter-spacing: -0.015em;
		line-height: 1.25;
		text-align: center;
	}

	@media (width < 40rem), (height < 34rem) {
		.canvas-of-word {
			--down: calc(var(--room) - 2rem);
			flex-direction: row;
			gap: 0.5rem;
			min-width: calc(var(--across) + 2rem);
			padding: 1rem;
		}

		.script {
			translate: none;
		}

		.cyrillic {
			max-width: none;
			max-height: var(--down);
			color: var(--color-dim);
			font-size: 0.9375rem;
			font-weight: 400;
			text-align: start;
			writing-mode: vertical-rl;
		}
	}
</style>
