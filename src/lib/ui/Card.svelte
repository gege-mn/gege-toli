<script lang="ts">
	// A surface that holds one thing: a word, a suggestion, a download. Across
	// its parts stack down; in the bichig site they stand side by side, left to
	// right, and the card is as tall as the room it is given. Never put a
	// person's name in one by itself: a name framed by a border can read as a
	// death notice.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';

	type Props = {
		/** Makes the whole card a link. */
		href?: string;
		as?: 'div' | 'section' | 'article' | 'li' | 'aside';
		tone?: 'plain' | 'wash' | 'accent';
		pad?: 'none' | 'sm' | 'md' | 'lg';
		children: Snippet;
		class?: string;
		/** The card's accessible name, when it is a section. */
		'aria-labelledby'?: string;
	};

	let {
		href,
		as = 'div',
		tone = 'plain',
		pad = 'md',
		children,
		class: className,
		'aria-labelledby': labelledby
	}: Props = $props();

	const vertical = isVertical();
	const classes = $derived([
		'card',
		tone,
		`pad-${pad}`,
		vertical && 'upright',
		href && 'link',
		className
	]);
</script>

{#if href}
	<svelte:element this={as} class={['holder', vertical && 'upright']}>
		<a class={classes} {href} aria-labelledby={labelledby}>{@render children()}</a>
	</svelte:element>
{:else}
	<svelte:element this={as} class={classes} aria-labelledby={labelledby}>
		{@render children()}
	</svelte:element>
{/if}

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		color: inherit;
		text-decoration: none;
	}

	/* A button is as wide as its words, not as the card. */
	.card > :global(.button:not(.block)) {
		align-self: flex-start;
	}

	.holder {
		display: flex;
		min-width: 0;
		list-style: none;
	}

	.holder > .card {
		flex: 1;
	}

	.wash {
		border-color: transparent;
		background: var(--color-wash);
	}

	.accent {
		border-color: color-mix(in srgb, var(--color-acc) 30%, transparent);
		background: color-mix(in srgb, var(--color-acc) 7%, var(--color-sheet));
	}

	.pad-sm {
		padding: 0.75rem;
	}

	.pad-md {
		padding: 1.25rem;
	}

	.pad-lg {
		padding: clamp(1.25rem, 3vw, 2rem);
	}

	.link {
		transition:
			border-color 0.18s,
			background-color 0.18s;
	}

	.link:hover {
		border-color: var(--color-acc);
	}

	.link:focus-visible {
		border-radius: var(--radius-lg);
	}

	.upright {
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		max-height: 100%;
	}

	.holder.upright {
		height: 100%;
	}
</style>
