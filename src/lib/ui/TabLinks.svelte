<script lang="ts">
	// The parts of a list as links, each with an address of its own, so it works without
	// JavaScript, can be shared and comes back on reload. The one shown has the mark the current
	// language has at the head of the page: a line under it, or on the bichig site at its left.
	import { formatCount } from '#lib/shell/numbers.ts';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the set is (read out). */
		label: Label;
		/** A count is written as it is given, or a number as numbers are. */
		tabs: readonly { href: string; label: Label; count?: number | string; current?: boolean }[];
		/** The parts of the whole page, on a line that parts them from what is under them. */
		large?: boolean;
		class?: string;
	};

	let { label, tabs, large = false, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<nav class={['tabs', vertical ? 'v' : 'h', large && 'large', className]} aria-label={spoken(label)}>
	{#each tabs as tab (tab.href)}
		<a href={tab.href} aria-current={tab.current ? 'page' : undefined}>
			<Text of={tab.label} />
			{#if tab.count !== undefined}
				<span class="figure">
					{typeof tab.count === 'number' ? formatCount(tab.count) : tab.count}
				</span>
			{/if}
		</a>
	{/each}
</nav>

<style>
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.75rem;
	}

	a {
		display: inline-flex;
		align-items: baseline;
		gap: 0.375rem;
		padding-block: 0.375rem;
		border-bottom: 2px solid transparent;
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 500;
		text-decoration: none;
	}

	a:hover {
		color: var(--color-acc);
	}

	a[aria-current] {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	.figure {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 400;
	}

	.v {
		gap: 1rem 0.75rem;
	}

	.v a {
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: 0 0.25rem 0 0.375rem;
		border: 0;
		border-left: 2px solid transparent;
		font-size: 1.1875rem;
	}

	.v a[aria-current] {
		border-color: var(--color-acc);
	}

	.v a :global(.mongol) {
		--leading: 1.3;
	}

	/* The bar of the current one lies on the line under them all. */
	.large {
		gap: 0 clamp(1.25rem, 3vw, 2.5rem);
	}

	.large a {
		gap: 0.5rem;
		margin-bottom: -1px;
		padding-block: 0.875rem 0.6875rem;
		border-bottom-width: 3px;
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1.4;
	}

	.large .figure {
		font-size: 1rem;
	}

	/* In bichig one stands under another, and the line at their right. */
	.large.v {
		flex-flow: column nowrap;
		gap: 1.625rem;
	}

	.large.v a {
		gap: 0.375rem;
		margin: 0 -1px 0 0;
		padding: 0 0.625rem 0 0;
		border: 0;
		border-right: 3px solid transparent;
		font-size: 1.625rem;
		font-weight: 400;
	}

	.large.v a[aria-current] {
		border-color: var(--color-acc);
	}

	/* On a phone the page begins close under them: a long one takes a second column. */
	@media (width < 48rem) {
		.v a {
			--down: 9.5rem;
		}

		.large {
			gap: 0 clamp(0.75rem, 8vw - 1rem, 1.375rem);
		}

		.large a {
			gap: 0.375rem;
			padding-block: 0.8125rem 0.625rem;
			font-size: clamp(1rem, 4.4vw, 1.0625rem);
			line-height: 1.5;
		}

		.large .figure {
			font-size: 0.875rem;
		}

		/* …and there side by side, as small ones do. */
		.large.v {
			flex-flow: row wrap;
			gap: 1rem 1.25rem;
		}

		.large.v a {
			margin: 0;
			padding: 0 0 0 0.375rem;
			border-right: 0;
			border-left: 3px solid transparent;
			font-size: 1.375rem;
		}
	}

	/* The narrowest have room for the names alone, on their one line. */
	@media (width < 22rem) {
		.large.h .figure {
			display: none;
		}
	}
</style>
