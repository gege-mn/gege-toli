<script lang="ts">
	// Tabs that are links: each part of a list has its own address, so it works without
	// JavaScript, can be shared and comes back on reload. They look like `Tabs`: a row across, a
	// column down the left in the bichig site. A count stands upright after a tab's words.
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from './Figure.svelte';
	import { sayNumber } from './format.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the set is (read out). */
		label: Label;
		tabs: readonly { href: string; label: Label; count?: number; current?: boolean }[];
		class?: string;
	};

	let { label, tabs, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<nav class={['tabs', vertical && 'upright', className]} aria-label={spoken(label)}>
	{#each tabs as tab (tab.href)}
		<a href={tab.href} aria-current={tab.current ? 'page' : undefined}>
			<Text of={tab.label} centre />
			{#if tab.count !== undefined}
				<span class="count figure"><Figure of={sayNumber(tab.count)} /></span>
			{/if}
		</a>
	{/each}
</nav>

<style>
	.tabs {
		display: flex;
		flex: none;
		gap: 0.25rem;
		padding: 0.25rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
		overflow-x: auto;
		scrollbar-width: none;
	}

	a {
		display: inline-flex;
		flex: 1 0 auto;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 2.5rem;
		padding: 0.375rem 0.875rem;
		border-radius: var(--radius-sm);
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 500;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	a:hover {
		color: var(--color-ink);
	}

	a[aria-current='page'] {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-ink);
	}

	a:focus-visible {
		border-radius: var(--radius-sm);
	}

	/* Logical sides: in a column the chip runs down it, as wide as the label. */
	.count {
		flex: none;
		min-inline-size: 1.5rem;
		padding-inline: 0.375rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-ink) 8%, transparent);
		font-size: 0.8125rem;
		line-height: 1.5;
		text-align: center;
	}

	.upright {
		flex-direction: column;
		align-self: flex-start;
		max-height: var(--room, 100%);
		overflow: hidden auto;
	}

	.upright a {
		flex: none;
		flex-direction: column;
		white-space: normal;
		min-width: 2.75rem;
		padding: 0.875rem 0.5rem;
		font-size: 1rem;
		font-weight: 400;
	}

	/* Four tabs share the room: a long name wraps into a second column. */
	.upright :global(.mongol) {
		--leading: 1.4;
		max-height: min(12rem, calc(var(--room, 48rem) / 4 - 4.5rem));
	}

	/* Too short to stand four one over another: side by side, each its column. */
	@media (height < 54rem) {
		.upright {
			flex-direction: row;
		}

		.upright :global(.mongol) {
			max-height: 12rem;
		}
	}

	/* A phone: two by two, so none is cut at the edge. */
	@media (width < 40rem) {
		.tabs:not(.upright) {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.tabs:not(.upright) a {
			white-space: normal;
			line-height: 1.25;
			text-align: center;
		}
	}
</style>
