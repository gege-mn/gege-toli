<script lang="ts">
	// A count and what it counts. The number stands upright in either mode; in
	// the bichig site the words stand in a column under it.
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';

	type Props = { value: number; label: Label; href?: string; tone?: 'plain' | 'warn' };

	let { value, label, href, tone = 'plain' }: Props = $props();

	const vertical = isVertical();
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	class={['stat', tone, vertical && 'v', href && 'link']}
>
	<span class="value upright-number"><Figure of={sayNumber(value)} /></span>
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
		align-items: center;
		min-width: 0;
		max-height: 100%;
		padding: 0.875rem 0.625rem;
	}

	.v .label {
		font-size: 1rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 10rem;
	}
</style>
