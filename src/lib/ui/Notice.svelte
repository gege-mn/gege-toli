<script lang="ts">
	// A message about the page or what was just done: information, success, a
	// warning or an error, each with its icon. An error is announced as it
	// appears; the others when `live` is set. Either is what came of a form, which
	// is brought into the window (`submit.ts`).
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Tone = 'info' | 'success' | 'warning' | 'error';

	type Props = {
		tone?: Tone;
		title?: Label;
		/** The words, when they are one message. */
		text?: Label;
		/** Anything longer, or with a link or a button. */
		children?: Snippet;
		/** Announce it when it appears (an error always is). */
		live?: boolean;
		class?: string;
	};

	let { tone = 'info', title, text, children, live = false, class: className }: Props = $props();

	const vertical = isVertical();
	const ICON: Record<Tone, IconName> = {
		info: 'info',
		success: 'success',
		warning: 'warning',
		error: 'error'
	};
	const role = $derived(tone === 'error' ? 'alert' : live ? 'status' : undefined);
</script>

<div
	class={['notice', tone, vertical && 'upright', className]}
	{role}
	data-result={role ? tone : undefined}
>
	<Icon name={ICON[tone]} size={20} />
	<div class="body">
		{#if title}<p class="title"><Text of={title} /></p>{/if}
		{#if text}<p class="text"><Text of={text} /></p>{/if}
		{@render children?.()}
	</div>
</div>

<style>
	.notice {
		--tone: var(--color-info);
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		width: fit-content;
		max-width: 44rem;
		padding: 0.25rem 0 0.25rem 1rem;
		border-left: 3px solid var(--tone);
		color: var(--color-ink);
		font-size: 1rem;
		line-height: 1.5;
	}

	.success {
		--tone: var(--color-ok);
	}

	.warning {
		--tone: var(--color-warn);
	}

	.error {
		--tone: var(--color-danger);
	}

	.notice > :global(svg) {
		flex: none;
		margin-top: 0.125rem;
		color: var(--tone);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	/* A button is as wide as its words, not as the notice. */
	.body > :global(.button) {
		align-self: flex-start;
		margin-top: 0.5rem;
	}

	p {
		margin: 0;
	}

	.title {
		--weight: var(--bold);
		font-weight: 600;
	}

	/* On the bichig site its columns stand side by side after the icon, short, since what the
	   message is about comes right under it. */
	.upright {
		--down: 8rem;
	}

	.upright .body {
		flex-flow: row wrap;
		align-items: flex-start;
		gap: 0.5rem 0.75rem;
	}

	.upright .body > :global(.button) {
		margin-top: 0;
	}

	.upright .title {
		color: var(--tone);
	}

	.upright :global(.mongol) {
		--leading: 1.45;
		font-size: 1.125rem;
	}
</style>
