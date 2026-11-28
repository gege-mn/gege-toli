<script lang="ts">
	// Counts in a row, each a quiet Stat, divided by hairlines rather than
	// boxed: for a page where the counts are a summary to read past, not
	// cards to press. In the bichig site they fill the room's height before
	// they take another column, as titem's lists do.
	import { isVertical } from '#lib/shell/locale.ts';
	import Stat from './Stat.svelte';
	import type { Label } from './words.ts';

	type Count = { value: number; label: Label; href?: string; tone?: 'plain' | 'warn' };
	type Props = { items: readonly Count[]; class?: string };

	let { items, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<ul class={['stats', vertical ? 'v' : 'h', className]}>
	{#each items as count, i (i)}
		<li><Stat {...count} quiet /></li>
	{/each}
</ul>

<style>
	.stats {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
	}

	/* Across: in a row that wraps, a hairline between. Each count draws the
	   line on its left and the strip clips the one that starts a row, so no
	   line hangs at the edge however the row wraps. */
	.h {
		flex-wrap: wrap;
		row-gap: 1rem;
		margin-left: -1.5rem;
		overflow: hidden;
	}

	.h li {
		margin-left: -1px;
		padding: 0 1.5rem;
		border-left: 1px solid var(--color-hairline);
	}

	.v {
		display: grid;
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		grid-template-rows: repeat(auto-fill, 10.5rem);
		gap: 1rem 1.5rem;
		height: min(var(--room) - 1rem, 42rem);
	}
</style>
