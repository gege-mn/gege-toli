<script lang="ts">
	// What a person has done, counted, on one dim line, or on the bichig site in columns side by
	// side. What they have not done is left out.
	import { isVertical } from '#lib/shell/locale.ts';
	import { formatCount } from '#lib/shell/numbers.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Props = {
		/** Before the counts: their role. */
		first?: Label;
		counts: readonly { label: Label; n: number }[];
	};

	let { first, counts }: Props = $props();

	const vertical = isVertical();
	const parts = $derived([
		...(first ? [{ label: first, n: 0 }] : []),
		...counts.filter((count) => count.n > 0)
	]);
</script>

<!-- eslint-disable svelte/no-useless-mustaches -- Svelte trims the spaces at an element's ends -->
{#if parts.length > 0}
	<p class={['tally', vertical ? 'v' : 'h']}>
		{#each parts as { label, n }, i (i)}{#if i > 0 && !vertical}<span aria-hidden="true">
					{' · '}
				</span>{/if}<span class="part">
				<Text of={label} />{#if n > 0}{' '}<span class="figure">{formatCount(n)}</span>{/if}
			</span>{/each}
	</p>
{/if}

<style>
	p {
		margin: 0;
		color: var(--color-dim);
		font-size: 1rem;
		line-height: 1.6;
	}

	.h .part {
		white-space: nowrap;
	}

	.v {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 0.875rem;
		font-size: 1.125rem;
	}

	.v .part {
		--down: 11rem;
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
	}

	.v .part :global(.mongol) {
		--leading: 1.3;
	}

	.v .figure {
		font-size: 1rem;
	}
</style>
