<script lang="ts">
	// A page under its title: what it is, a line about it, and then the page itself. Across they
	// stand one under another. On the bichig site the title stands down the left, as on the spine
	// of a book, with the line about it in the columns after it, and the page fills the rest of
	// the window from the left before it goes on down; on a phone the title's columns come first
	// and the page under them.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { evenLength } from './length.ts';
	import Text from './Text.svelte';
	import { shown, type Label } from './words.ts';

	type Props = {
		title: Label;
		/** What the page is for, in a line. */
		lead?: Label;
		/** After the title and its line: a date, a count, what can be done here. */
		head?: Snippet;
		/** A small, dim title, over a list that speaks for itself. */
		quiet?: boolean;
		/** On the bichig site what `head` holds stands under the title: the page needs its width. */
		stacked?: boolean;
		/** Across, as wide as a form or a text is read. In bichig the window is filled from the left. */
		narrow?: boolean;
		children?: Snippet;
	};

	let {
		title,
		lead,
		head,
		quiet = false,
		stacked = false,
		narrow = false,
		children
	}: Props = $props();

	const vertical = isVertical();

	// On a phone the title and its line are as long as their columns come to, known from their
	// letters, so that the page begins close under them.
	const tall = $derived(evenLength(shown(title), quiet ? 14 : 8.5));
	const long = $derived(lead ? evenLength(shown(lead), 16) : 0);
</script>

<div
	class={['page', vertical ? 'v' : 'h', quiet && 'quiet', stacked && 'stacked', narrow && 'narrow']}
	style:--title={vertical ? tall.toFixed(2) : undefined}
	style:--lead={vertical && lead ? long.toFixed(2) : undefined}
>
	<header>
		<h1><Text of={title} /></h1>
		{#if lead}<p class="lead"><Text of={lead} /></p>{/if}
		{@render head?.()}
	</header>
	{#if children}<div class="inside">{@render children()}</div>{/if}
</div>

<style>
	.page {
		display: grid;
		width: 100%;
		max-width: calc(var(--page) + 2 * var(--gutter));
		padding: 2rem var(--gutter) 4.5rem;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		--weight: var(--bold);
		font-size: 2.5rem;
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.15;
		text-wrap: balance;
	}

	.lead {
		color: var(--color-dim);
		font-size: 1.125rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.inside {
		display: grid;
		gap: 3rem;
		align-content: start;
		min-width: 0;
	}

	.h {
		gap: 2.25rem;
	}

	.h header {
		display: grid;
		justify-items: start;
		gap: 0.625rem;
	}

	.h .lead {
		max-width: 40rem;
	}

	.h.narrow .inside {
		max-width: 40rem;
	}

	.v {
		grid-template-columns: auto minmax(0, 1fr);
		gap: clamp(1.5rem, 3.5vw, 3rem);
		max-width: none;
	}

	.v header {
		position: sticky;
		top: 1.5rem;
		display: flex;
		align-items: flex-start;
		align-self: start;
		gap: 0.75rem;
	}

	@media (width >= 48rem) {
		.v.stacked header {
			flex-direction: column;
			gap: 1.75rem;
			max-width: 6rem;
		}
	}

	.v h1 {
		font-size: 2.5rem;
		letter-spacing: 0;
	}

	.v h1 :global(.mongol) {
		--leading: 1.2;
		max-height: min(32rem, calc(100dvh - 3rem));
	}

	.v .lead :global(.mongol) {
		--leading: 1.5;
		max-height: min(28rem, calc(100dvh - 3rem));
	}

	.quiet .inside {
		gap: 2rem;
	}

	.quiet h1 {
		--weight: 400;
		color: var(--color-dim);
		font-size: 1.0625rem;
		font-weight: 500;
		letter-spacing: 0;
	}

	.h.quiet {
		gap: 1.5rem;
		padding-top: 1.25rem;
	}

	.v.quiet h1 {
		font-size: 1.25rem;
	}

	@media (width < 48rem) {
		.page {
			padding-top: 1.25rem;
		}

		h1 {
			font-size: 1.875rem;
		}

		.lead {
			font-size: 1.0625rem;
		}

		.h {
			gap: 1.75rem;
		}

		.inside {
			gap: 2.5rem;
		}

		.v {
			grid-template-columns: minmax(0, 1fr);
		}

		.v header {
			position: static;
			gap: 1.25rem;
		}

		.v h1 {
			font-size: 2rem;
		}

		/* A word may be drawn a little longer than its letters say. */
		.v h1 :global(.mongol) {
			max-height: min(18rem, var(--title) * var(--stretch) * 1.1em);
		}

		.v .lead :global(.mongol) {
			max-height: min(18rem, var(--lead) * var(--stretch) * 1.06em);
		}
	}
</style>
