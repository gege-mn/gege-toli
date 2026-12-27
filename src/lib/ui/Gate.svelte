<script lang="ts">
	// A page that asks for one thing, or says one: a single panel in the middle of the window, its
	// title in it. Across, the title, a line about it, what is asked and the button stand one under
	// another; on the bichig site they follow each other from the left, and the button is last.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { evenLength } from './length.ts';
	import Text from './Text.svelte';
	import { shown, type Label } from './words.ts';

	type Props = {
		title: Label;
		/** What it is, or what comes next, in a line. */
		lead?: Label;
		children?: Snippet;
		/** What is pressed. */
		foot?: Snippet;
	};

	let { title, lead, children, foot }: Props = $props();

	const vertical = isVertical();

	// On a phone the title is as long as its columns come to, so that nothing gapes under it.
	const tall = $derived(evenLength(shown(title), 7.5));
</script>

<div class={['gate', vertical ? 'v' : 'h']} style:--title={vertical ? tall.toFixed(2) : undefined}>
	<div class="panel">
		<h1><Text of={title} /></h1>
		{#if lead}<p class="lead"><Text of={lead} /></p>{/if}
		{#if children}<div class="inside">{@render children()}</div>{/if}
		{#if foot}<div class="foot">{@render foot()}</div>{/if}
	</div>
</div>

<style>
	.gate {
		display: grid;
		justify-items: center;
		padding: clamp(1.25rem, 11dvh, 7rem) var(--gutter) 5rem;
	}

	.panel {
		display: grid;
		gap: 1.5rem;
		min-width: 0;
		padding: 2rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		--weight: var(--bold);
		font-size: 2rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
		text-wrap: balance;
	}

	.lead {
		color: var(--color-dim);
		font-size: 1.0625rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.inside {
		display: grid;
		gap: 1.25rem;
		min-width: 0;
	}

	.h .panel {
		width: 100%;
		max-width: 28rem;
	}

	.h .lead {
		margin-top: -0.75rem;
	}

	.h .foot {
		display: grid;
	}

	/* A long bichig word must not push the button out: the columns give way first. */
	.v .panel {
		display: flex;
		align-items: flex-start;
		gap: 2rem;
		max-width: 100%;
	}

	.v h1 {
		font-size: 2.25rem;
		letter-spacing: 0;
	}

	.v h1 :global(.mongol) {
		--down: 21rem;
		--leading: 1.2;
	}

	.v .lead {
		--down: 16rem;
		font-size: 1.1875rem;
	}

	.v .lead :global(.mongol) {
		--leading: 1.5;
	}

	.v .foot {
		align-self: flex-end;
	}

	@media (width < 48rem) {
		.gate {
			padding-top: 1.25rem;
		}

		.panel {
			width: 100%;
			padding: 1.25rem;
		}

		.v .panel {
			flex-wrap: wrap;
			gap: 1.5rem 1.25rem;
		}

		.v h1 {
			font-size: 2rem;
		}

		/* A word may be drawn a little longer than its letters say. */
		.v h1 :global(.mongol) {
			--down: calc(var(--title) * var(--stretch) * 1.1em);
		}

		.v .lead {
			--down: 13rem;
			flex: 1;
		}

		.v .inside {
			flex-basis: 100%;
		}

		.v .foot {
			margin-left: auto;
		}
	}
</style>
