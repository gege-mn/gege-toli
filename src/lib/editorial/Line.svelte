<script lang="ts">
	// One thing said of a suggestion: what it is, dim, and beside it the thing itself. In a `dl`
	// (`.lines` in layout.css) they stand one under another; on the bichig site what it is stands
	// in a column at the left, and they stand side by side.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Props = { label: Label; children: Snippet };

	let { label, children }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['line', vertical ? 'v' : 'h']}>
	<dt><Text of={label} /></dt>
	<dd>{@render children()}</dd>
</div>

<style>
	.line {
		display: grid;
		align-items: start;
	}

	dt {
		color: var(--color-dim);
		font-size: 0.9375rem;
		line-height: 1.6;
	}

	dd {
		min-width: 0;
		margin: 0;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.h {
		grid-template-columns: 8.5rem minmax(0, 1fr);
		gap: 0.125rem 1.25rem;
	}

	/* On the line of what stands beside it, which is a little larger. */
	.h dt {
		padding-top: 0.09375rem;
	}

	.v {
		--down: 11rem;
		grid-template-columns: minmax(1.75rem, auto) minmax(0, auto);
		justify-content: start;
		gap: 0.75rem;
		max-width: min(100%, 38rem);
	}

	.v dt {
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.35;
	}

	.v dd :global(.mongol.text) {
		font-size: 1.1875rem;
	}

	@media (width < 48rem) {
		.h {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
