<script lang="ts">
	// Counts in a row, each its number over its words, divided by hairlines
	// rather than boxed: on the bichig site the number lies in its own column
	// and the words stand in theirs beside it. A count with somewhere to go is
	// a link.
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Count = { value: number; label: Label; href?: string; tone?: 'plain' | 'warn' };
	type Props = { items: readonly Count[]; class?: string };

	let { items, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<ul class={['counts', vertical ? 'v' : 'h', className]}>
	{#each items as c, i (i)}
		<li>
			<svelte:element this={c.href ? 'a' : 'span'} href={c.href} class={['count', c.tone]}>
				<span class="value figure"><Figure of={sayNumber(c.value)} /></span>
				<span class="label"><Text of={c.label} /></span>
			</svelte:element>
		</li>
	{/each}
</ul>

<style>
	.counts {
		display: flex;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
	}

	.count {
		display: flex;
		gap: 0.25rem;
		color: inherit;
		text-decoration: none;
	}

	a.count:hover .label {
		color: var(--color-acc);
	}

	.value {
		font-size: 1.75rem;
		font-weight: 300;
		line-height: 1.1;
	}

	.warn .value {
		color: var(--color-warn);
	}

	.label {
		color: var(--color-dim);
		font-size: 0.875rem;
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

	.h .count {
		flex-direction: column;
	}

	/* In columns: each count a pair of columns, the number lying in the first
	   and its words standing in the second, set in a grid that fills the
	   room's height before it takes another column, as titem's lists do. */
	.v {
		display: grid;
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		grid-template-rows: repeat(auto-fill, 10.5rem);
		gap: 1rem 1.5rem;
		height: min(var(--room) - 1rem, 42rem);
	}

	.v .count {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.375rem;
		height: 100%;
	}

	.v .label {
		font-size: 1rem;
	}

	.v .label :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}
</style>
