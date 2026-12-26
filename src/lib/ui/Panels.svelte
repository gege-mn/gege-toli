<script lang="ts">
	// Panels of one page. On the bichig site they stand side by side, as its columns do, and fill the
	// window before they go on under one another; across they stand one under another, or two by
	// two where they are small (`small`) and the window wide.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';

	type Props = { small?: boolean; children: Snippet; class?: string };

	let { small = false, children, class: className }: Props = $props();
</script>

<div class={['panels', isVertical() ? 'v' : 'h', small && 'small', className]}>
	{@render children()}
</div>

<style>
	.panels {
		display: grid;
		gap: 1.25rem;
		align-items: start;
		min-width: 0;
	}

	.h.small {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		align-items: stretch;
	}

	@media (width < 48rem) {
		.panels {
			gap: 0.875rem;
		}
	}
</style>
