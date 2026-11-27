<script lang="ts">
	// A part of an admin page under its heading. Across, the parts stack down
	// the page; in the bichig site each stands as tall as the canvas, its
	// heading the first column and its items in columns after it.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Card from '#lib/ui/Card.svelte';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';

	type Props = {
		id: string;
		title: Label;
		/** How many it holds, beside the heading. */
		count?: number;
		hint?: Label;
		tone?: 'plain' | 'wash' | 'accent';
		children: Snippet;
	};

	let { id, title, count, hint, tone = 'plain', children }: Props = $props();

	const vertical = isVertical();
</script>

<Card as="section" {tone} pad="lg" class="section" aria-labelledby="{id}-title">
	<div class={['head', vertical && 'v']}>
		<h2 id="{id}-title" class={[vertical && 'v']}>
			<Text of={title} />
			{#if count !== undefined}<span class="count upright-number">
					<Figure of={sayNumber(count)} />
				</span>{/if}
		</h2>
		{#if hint}<p class="hint"><Text of={hint} /></p>{/if}
	</div>
	<div class={['body', vertical && 'v']}>{@render children()}</div>
</Card>

<style>
	.head {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	h2 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		font-size: 1.125rem;
		font-weight: 500;
	}

	.count {
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 400;
	}

	.hint {
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
	}

	/* In columns: the heading, its hint, then the items, left to right. */
	.head.v {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	h2.v {
		flex-direction: column;
		align-items: center;
		font-size: 1.375rem;
		font-weight: 400;
	}

	.head.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	.body.v {
		flex-direction: row;
		align-items: stretch;
		gap: 1rem;
		max-height: 100%;
	}
</style>
