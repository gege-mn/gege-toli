<script lang="ts">
	// A count and what it counts. Across the number stands over its words; in
	// the bichig site the number lies in its own column, the words in theirs
	// beside it. `quiet` drops the box, for counts set in a row with hairlines
	// between (Stats).
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from './Figure.svelte';
	import { sayNumber } from './format.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		value: number;
		label: Label;
		href?: string;
		tone?: 'plain' | 'warn';
		/** No box: the number over its words, and nothing round them. */
		quiet?: boolean;
	};

	let { value, label, href, tone = 'plain', quiet = false }: Props = $props();

	const vertical = isVertical();
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	class={['stat', tone, vertical && 'v', href && 'link', quiet && 'quiet']}
>
	<span class="value figure"><Figure of={sayNumber(value)} /></span>
	<span class="label"><Text of={label} /></span>
</svelte:element>

<style>
	.stat {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 7rem;
		padding: 0.875rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		color: inherit;
		text-decoration: none;
	}

	.link:hover {
		border-color: var(--color-acc);
	}

	.quiet {
		min-width: 0;
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}

	.quiet.link:hover .label {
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

	.v {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
		min-width: 0;
		max-height: 100%;
		padding: 1rem 0.75rem;
	}

	.v.quiet {
		gap: 0.375rem;
		height: 100%;
		padding: 0;
	}

	.v .value {
		--leading: 1.1;
		line-height: 1.1;
	}

	.v .label {
		font-size: 1rem;
	}

	.stat.v :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}
</style>
