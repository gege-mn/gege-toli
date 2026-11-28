<script lang="ts">
	// A part of an admin page under its heading, set off by a hairline as
	// titem's admin sets off its parts: no card, so nothing on these pages is a
	// box in a box. Across, the parts stack down the page; in the bichig site
	// each stands along the canvas, its heading the first column and its items
	// in columns after it. What waits for the viewer (`accent`) and what only
	// editors see (`wash`) sit on a soft ground of their own.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Figure from '#lib/ui/Figure.svelte';
	import { sayNumber } from '#lib/ui/format.ts';
	import Text from '#lib/ui/Text.svelte';
	import type { Label } from '#lib/ui/words.ts';

	type Props = {
		id: string;
		title: Label;
		/** How many it holds, beside the heading. */
		count?: number;
		hint?: Label;
		tone?: 'plain' | 'wash' | 'accent';
		children: Snippet;
		class?: string;
	};

	let { id, title, count, hint, tone = 'plain', children, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<section class={['part', tone, vertical ? 'v' : 'h', className]} aria-labelledby="{id}-title">
	<div class="head">
		<h2 id="{id}-title">
			<Text of={title} />
			{#if count !== undefined}<span class="count figure">
					<Figure of={sayNumber(count)} />
				</span>{/if}
		</h2>
		{#if hint}<p class="hint"><Text of={hint} /></p>{/if}
	</div>
	<div class="body">{@render children()}</div>
</section>

<style>
	.part {
		display: flex;
		gap: 0.875rem;
		min-width: 0;
		margin: 0;
	}

	.head {
		display: flex;
		flex: none;
		gap: 0.25rem;
	}

	h2 {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		margin: 0;
		font-size: 1.125rem;
		font-weight: 600;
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
		line-height: 1.5;
	}

	.body {
		display: flex;
		gap: 0.75rem;
		min-width: 0;
	}

	.accent,
	.wash {
		border-radius: 1.25rem;
	}

	.accent {
		background: color-mix(in srgb, var(--color-acc) 7%, transparent);
	}

	.wash {
		background: var(--color-wash);
	}

	/* Across: a hairline over each part, the heading over its items. */
	.h {
		flex-direction: column;
		padding-top: 1.5rem;
		border-top: 1px solid var(--color-hairline);
	}

	.h .head,
	.h .body {
		flex-direction: column;
	}

	.h.accent,
	.h.wash {
		padding: 1.25rem 1.375rem;
		border-top: 0;
	}

	/* In columns: a hairline before each part, the heading standing first and
	   the items after it, as tall as the room. */
	.v {
		flex: none;
		flex-direction: row;
		align-items: flex-start;
		max-height: var(--room);
		padding-left: clamp(1.25rem, 2.5vw, 2rem);
		border-left: 1px solid var(--color-hairline);
	}

	.v .head {
		flex-direction: row;
		align-items: flex-start;
		max-height: 100%;
	}

	.v h2 {
		flex-direction: column;
		align-items: center;
		font-size: 1.3125rem;
		font-weight: 400;
	}

	.v .hint {
		font-size: 1rem;
	}

	.v :global(.mongol) {
		--leading: 1.4;
		max-height: 100%;
	}

	.v .head :global(.mongol) {
		max-height: calc(var(--room) - 2rem);
	}

	.v .body {
		flex-direction: row;
		align-items: flex-start;
		gap: 1rem;
		max-height: 100%;
	}

	.v.accent,
	.v.wash {
		padding: 1rem;
		border-left: 0;
	}
</style>
