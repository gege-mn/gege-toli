<script lang="ts" generics="T extends string">
	// A choice between views of one list, each its own address: links that look
	// like tabs, so the choice works without JavaScript and can be shared.
	// Across they run in a row; in the bichig site they stand in a column.
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import { spoken, type Label } from './words.ts';

	type Props = {
		/** What the choice is (read out). */
		label: Label;
		items: readonly { value: T; label: Label; href: string }[];
		value: T;
		class?: string;
	};

	let { label, items, value, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<nav class={['segments', vertical && 'upright', className]} aria-label={spoken(label)}>
	{#each items as item (item.value)}
		<a href={item.href} aria-current={item.value === value ? 'page' : undefined}>
			<Text of={item.label} centre />
		</a>
	{/each}
</nav>

<style>
	.segments {
		display: inline-flex;
		flex: none;
		flex-wrap: wrap;
		gap: 0.25rem;
		padding: 0.25rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
	}

	a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.5rem;
		padding: 0.375rem 0.875rem;
		border-radius: var(--radius-sm);
		color: var(--color-dim);
		font-size: 0.9375rem;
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

	a[aria-current] {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-ink);
	}

	a:focus-visible {
		border-radius: var(--radius-sm);
	}

	.upright {
		flex-direction: column;
		flex-wrap: nowrap;
		align-self: flex-start;
		max-height: 100%;
	}

	.upright a {
		min-width: 2.75rem;
		padding: 0.875rem 0.5rem;
		font-size: 1.0625rem;
		font-weight: 400;
	}

	.upright :global(.mongol) {
		--leading: 1.4;
	}
</style>
