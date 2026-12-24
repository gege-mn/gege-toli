<script lang="ts">
	// What a list shows when there is nothing in it: what that means, and what to do next.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		title: Label;
		text?: Label;
		/** A button or a link to what comes next. */
		action?: Snippet;
		/** One dim line, for a part of a page one reads past on the way to what is there. */
		quiet?: boolean;
		class?: string;
	};

	let { title, text, action, quiet = false, class: className }: Props = $props();

	const vertical = isVertical();
</script>

<div class={['empty', vertical ? 'v' : 'h', quiet && 'quiet', className]}>
	<div class="words">
		<p class="title"><Text of={title} /></p>
		{#if text}<p class="text"><Text of={text} /></p>{/if}
	</div>
	{#if action}<div class="action">{@render action()}</div>{/if}
</div>

<style>
	.empty {
		display: grid;
		justify-items: start;
		gap: 1.25rem;
	}

	.words {
		display: flex;
		gap: 0.375rem 0.75rem;
	}

	.h .words {
		flex-direction: column;
	}

	p {
		max-width: 38rem;
		margin: 0;
	}

	.title {
		font-size: 1.125rem;
		font-weight: 500;
	}

	.text,
	.quiet .title {
		color: var(--color-dim);
		font-size: 1rem;
		font-weight: 400;
	}

	.v .title {
		font-size: 1.375rem;
	}

	.v .text,
	.v.quiet .title {
		font-size: 1.125rem;
	}

	.v :global(.mongol) {
		--leading: 1.45;
	}
</style>
