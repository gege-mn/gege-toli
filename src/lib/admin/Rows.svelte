<script lang="ts">
	// A list down the page, a hairline over each of its items. The `li`s are the caller's. With
	// `beside`, on the bichig site, as many of them stand side by side as fit, hung from one line.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';

	type Props = { beside?: boolean; children: Snippet };

	let { beside = false, children }: Props = $props();

	const vertical = isVertical();
</script>

<ul class={[beside && vertical && 'beside']}>{@render children()}</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		container-type: inline-size;
	}

	ul > :global(li) {
		padding-block: 0.875rem;
		border-top: 1px solid var(--color-hairline);
	}

	/* The first in a panel has the panel's own edge over it. */
	:global(.panel) ul > :global(li:first-child) {
		padding-top: 0;
		border-top: 0;
	}

	ul > :global(li:last-child) {
		padding-bottom: 0;
	}

	.beside {
		display: flex;
		flex-wrap: wrap;
	}

	.beside > :global(li) {
		flex: 1 0 auto;
		max-width: 100%;
		padding-right: 1.75rem;
	}
</style>
