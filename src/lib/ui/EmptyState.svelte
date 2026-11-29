<script lang="ts">
	// What a list or a search shows when there is nothing in it: what that
	// means, and what to do next. `quiet` makes it one dim line with a small
	// icon and no frame, for a part of a page one reads past on the way to
	// what is there (an editor's queue that is empty).
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		title: Label;
		text?: Label;
		icon?: IconName;
		/** A button or a link to what comes next. */
		action?: Snippet;
		/** One quiet line, not a framed block. */
		quiet?: boolean;
		class?: string;
	};

	let { title, text, icon = 'empty', action, quiet = false, class: className }: Props = $props();

	const vertical = isVertical();
</script>

{#if quiet}
	<p class={['quiet', vertical && 'quiet-v', className]}>
		<Icon name={icon} size={16} />
		<Text of={title} />
		{#if text}<Text of={text} class="more" />{/if}
	</p>
{:else}
	<div class={['empty', vertical && 'upright', className]}>
		<span class="mark"><Icon name={icon} size={24} /></span>
		<p class="title"><Text of={title} /></p>
		{#if text}<p class="text"><Text of={text} /></p>{/if}
		{#if action}<div class="action">{@render action()}</div>{/if}
	</div>
{/if}

<style>
	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		padding: clamp(2rem, 6vw, 3.5rem) 1.5rem;
		border: 1px dashed var(--color-hairline);
		border-radius: var(--radius-lg);
		color: var(--color-dim);
		text-align: center;
	}

	.mark {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		margin-bottom: 0.25rem;
		border-radius: 999px;
		background: var(--color-wash);
		color: var(--color-ink);
	}

	p {
		margin: 0;
		max-width: 32rem;
	}

	.title {
		color: var(--color-ink);
		font-size: 1.0625rem;
		font-weight: 600;
	}

	.text {
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	.action {
		margin-top: 0.75rem;
	}

	/* In columns, left to right, from the top. */
	.upright {
		flex-direction: row;
		align-items: flex-start;
		align-self: flex-start;
		gap: 0.75rem;
		max-height: 100%;
		padding: 1.5rem;
		text-align: start;
	}

	.upright .mark {
		margin: 0;
	}

	.upright .title {
		font-weight: 400;
		font-size: 1.25rem;
	}

	.upright p {
		max-width: none;
		max-height: 100%;
	}

	.upright :global(.mongol) {
		--leading: 1.6;
		max-height: 100%;
	}

	.quiet {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.375rem 0.5rem;
		margin: 0;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.quiet :global(.more) {
		flex-basis: 100%;
	}

	.quiet-v {
		flex-direction: column;
		flex-wrap: nowrap;
		align-self: flex-start;
		max-height: 100%;
		font-size: 1rem;
	}

	.quiet-v :global(.mongol) {
		--leading: 1.4;
		max-height: calc(var(--room, 100vh) - 2.5rem);
	}

	.upright .action {
		margin: 0 0 0 0.5rem;
	}
</style>
