<script lang="ts">
	// What a list of the editors' work stands in, one panel as titem lists its rows. Across, a
	// row each; in the bichig site the rows are strips of columns, and a tall window stacks two or
	// three of them before the list goes on to the right. An item's letters are sized from the
	// height it has (`--row`).
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';

	let { children }: { children: Snippet } = $props();
</script>

<ul class={['list', isVertical() ? 'v' : 'h']}>{@render children()}</ul>

<style>
	.list {
		display: flex;
		margin: 0;
		padding: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-sheet);
		list-style: none;
	}

	.h {
		flex-direction: column;
		padding: 0.25rem 1rem;
	}

	.h > :global(li) {
		border-bottom: 1px solid var(--color-hairline);
	}

	.h > :global(li:last-child) {
		border-bottom: 0;
	}

	@media (width < 30rem) {
		.h {
			padding-inline: 0.75rem;
		}
	}

	.v {
		--rows: 1;
		--row: calc((var(--room) - 2px) / var(--rows));
		display: grid;
		flex: none;
		grid-auto-columns: max-content;
		grid-auto-flow: column;
		grid-template-rows: repeat(var(--rows), var(--row));
		align-self: flex-start;
		overflow: clip;
	}

	@media (height >= 45rem) {
		.v:has(> :global(:nth-child(2))) {
			--rows: 2;
		}
	}

	@media (height >= 64rem) {
		.v:has(> :global(:nth-child(3))) {
			--rows: 3;
		}
	}

	/* A hairline over and before each, the outer ones under the panel's own edge. */
	.v > :global(li) {
		margin: -1px 0 0 -1px;
		padding: 1rem;
		border: 0 solid var(--color-hairline);
		border-width: 1px 0 0 1px;
	}
</style>
