<script lang="ts">
	// Panels of one page. On the bichig site they stand side by side, as its columns do, and fill the
	// window before they go on under one another; across they stand one under another, or, where
	// they are small (`small`), as many in a row as fit. What the page asks for once the rest is
	// done, why and the way to send it, stays in sight at their right (`beside`).
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import { inSight } from './in-sight.ts';

	type Props = { small?: boolean; beside?: Snippet; children: Snippet; class?: string };

	let { small = false, beside, children, class: className }: Props = $props();
</script>

<div class={['panels', isVertical() ? 'v' : 'h', small && 'small', beside && 'two', className]}>
	{#if beside}
		<div class="rest">{@render children()}</div>
		<div class="beside" {@attach inSight}>{@render beside()}</div>
	{:else}
		{@render children()}
	{/if}
</div>

<style>
	.panels,
	.rest {
		display: grid;
		gap: 1.25rem;
		align-items: start;
		min-width: 0;
	}

	.h.small:not(.two),
	.h.small > .rest {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
	}

	.h.small > .rest {
		--basis: 17rem;
	}

	.beside {
		position: sticky;
		top: min(1.5rem, calc(100dvh - 1.5rem - var(--tall, 0px)));
		min-width: 0;
	}

	@media (width >= 64rem) {
		.h.two {
			grid-template-columns: minmax(0, 1.7fr) minmax(20rem, 1fr);
		}
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
	}

	.v > .rest {
		display: contents;
	}

	.v > .beside {
		flex: var(--beside-share, 1) 1 min(100%, var(--beside, 17rem));
		align-self: flex-start;
	}

	@media (width < 48rem) {
		.panels,
		.rest {
			gap: 0.875rem;
		}
	}
</style>
