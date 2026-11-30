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
		padding: 0.875rem 1rem;
		border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);
		border-radius: var(--radius-md);
		background: color-mix(in srgb, var(--tone) 7%, var(--color-paper));
		color: var(--color-ink);
		font-size: 0.9375rem;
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
		margin-top: 0.0625rem;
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
		margin-top: 0.375rem;
	}

	.upright .body > :global(.button) {
		margin-top: 0;
	}

	p {
		margin: 0;
	}

	.title {
		font-weight: 600;
	}

	/* In columns: the icon at the top left, the words in columns after it. */
	.upright {
		flex-direction: column;
		align-items: center;
		align-self: flex-start;
		max-height: 100%;
		padding: 1rem 0.75rem;
		font-size: 1rem;
	}

	.upright .body {
		flex-direction: row;
		gap: 0.5rem;
		max-height: 100%;
	}

	.upright .title {
		font-weight: 400;
		color: var(--tone);
	}

	/* Under its icon and padding, and often under a field's label too, where
	   a percentage has no height to resolve against. */
	.notice.upright :global(.mongol) {
		--leading: 1.6;
		max-height: calc(var(--form-room, var(--room, 100vh)) - 7rem);
	}

	.upright > :global(svg) {
		margin: 0;
	}
</style>
