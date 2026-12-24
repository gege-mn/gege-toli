<script lang="ts">
	// What few come for, folded under one line: what it is, how it is set now beside it, and a mark
	// that turns as it opens. On the bichig site the line stands as a column, and what it holds
	// opens under it as across.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		title: Label;
		/** Makes the title a heading of this level, for a fold that is a part of the page. */
		level?: 2 | 3;
		/** Of the heading. */
		id?: string;
		/** How it is set now. */
		now?: Label;
		open?: boolean;
		children: Snippet;
	};

	let { title, level, id, now, open = false, children }: Props = $props();

	const vertical = isVertical();
</script>

<details class={['fold', vertical ? 'v' : 'h']} {open}>
	<summary>
		{#if level}
			<svelte:element this={`h${level}`} {id}><Text of={title} /></svelte:element>
		{:else}
			<Text of={title} />
		{/if}
		{#if now}<span class="now"><Text of={now} /></span>{/if}
		<span class="turn"><Icon name="chevron-down" size={18} /></span>
	</summary>
	<div class="inside">{@render children()}</div>
</details>

<style>
	summary {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2.75rem;
		color: var(--color-dim);
		font-weight: 550;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:hover {
		color: var(--color-acc);
	}

	h2,
	h3 {
		margin: 0;
		font: inherit;
	}

	.now {
		font-weight: 400;
	}

	.turn {
		display: flex;
		transition: rotate 0.18s;
	}

	[open] > summary .turn {
		rotate: 180deg;
	}

	.inside {
		padding-block: 0.75rem 1rem;
	}

	/* How it is set now is the next column, and the mark stands under the first. */
	.v > summary {
		display: inline-grid;
		grid-template-columns: auto auto;
		place-items: start center;
		min-width: 1.75rem;
		font-size: 1.1875rem;
	}

	.v .turn {
		grid-area: 2 / 1;
	}

	.v > summary :global(.mongol) {
		--leading: 1.3;
	}
</style>
