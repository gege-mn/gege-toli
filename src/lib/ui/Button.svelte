<script lang="ts">
	// A button, or a link that looks like one (`href`). Across it holds a line;
	// in the bichig site it stands upright, a tall rounded tab with its icon on
	// top and its word in a column under it.
	import type { Snippet } from 'svelte';
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import { spoken, tooltip, type Label } from './words.ts';

	type Props = {
		/** What it says. With `iconOnly`, what it is called (read out, and its tooltip across). */
		label: Label;
		icon?: IconName;
		/** Shows the icon alone. */
		iconOnly?: boolean;
		variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
		size?: 'md' | 'sm';
		/** Makes it a link. */
		href?: string;
		type?: 'button' | 'submit' | 'reset';
		disabled?: boolean;
		/**
		 * Working: it cannot be pressed again, and says so to screen readers. It
		 * stays focusable (`aria-disabled`, not `disabled`), so focus is not
		 * dropped to the page while a form is sent.
		 */
		busy?: boolean;
		/** Fills its row (across) or its column (in bichig). */
		block?: boolean;
		/** Something after the label, such as a count. */
		after?: Snippet;
		class?: string;
	} & Omit<HTMLButtonAttributes & HTMLAnchorAttributes, 'type' | 'class' | 'children'>;

	let {
		label,
		icon,
		iconOnly = false,
		variant = 'secondary',
		size = 'md',
		href,
		type = 'button',
		disabled = false,
		busy = false,
		block = false,
		after,
		class: className,
		...rest
	}: Props = $props();

	const vertical = isVertical();
	const onclick = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
		// Also catches Enter in a field, which presses the form's submit button.
		if (busy) event.preventDefault();
		else (rest as HTMLButtonAttributes).onclick?.(event);
	};
	const classes = $derived([
		'button',
		variant,
		size,
		vertical && 'upright',
		iconOnly && 'icon-only',
		block && 'block',
		className
	]);
</script>

{#snippet inside()}
	{#if icon}<Icon name={icon} size={size === 'sm' ? 16 : 18} />{/if}
	{#if !iconOnly}<Text of={label} centre />{/if}
	{@render after?.()}
{/snippet}

{#if href && !disabled}
	<a
		{...rest as HTMLAnchorAttributes}
		class={classes}
		{href}
		aria-label={iconOnly ? spoken(label) : undefined}
		title={iconOnly ? tooltip(label) : undefined}
	>
		{@render inside()}
	</a>
{:else}
	<button
		{...rest as HTMLButtonAttributes}
		class={classes}
		{type}
		{disabled}
		{onclick}
		aria-disabled={busy || undefined}
		aria-busy={busy || undefined}
		aria-label={iconOnly ? spoken(label) : undefined}
		title={iconOnly ? tooltip(label) : undefined}
	>
		{@render inside()}
	</button>
{/if}

<style>
	.button {
		--fg: var(--color-ink);
		--bg: transparent;
		--edge: var(--color-hairline);
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.5rem 1.125rem;
		border: 1px solid var(--edge);
		border-radius: var(--radius-md);
		background: var(--bg);
		color: var(--fg);
		font: inherit;
		font-size: 1rem;
		font-weight: 500;
		line-height: 1.3;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 0.18s,
			border-color 0.18s,
			color 0.18s,
			opacity 0.18s;
	}

	.button:hover:not(:disabled, [aria-disabled='true']) {
		--edge: var(--color-acc);
		--fg: var(--color-acc);
	}

	.button:focus-visible {
		border-radius: var(--radius-md);
	}

	.primary {
		--fg: var(--color-on-acc);
		--bg: var(--color-acc-fill);
		--edge: transparent;
	}

	.primary:hover:not(:disabled, [aria-disabled='true']) {
		--fg: var(--color-on-bar);
		--bg: var(--color-bar);
		--edge: transparent;
	}

	.quiet {
		--edge: transparent;
	}

	.quiet:hover:not(:disabled, [aria-disabled='true']) {
		--bg: var(--color-wash);
		--edge: transparent;
	}

	.danger {
		--fg: var(--color-danger);
		--edge: color-mix(in srgb, var(--color-danger) 40%, transparent);
	}

	.danger:hover:not(:disabled, [aria-disabled='true']) {
		--fg: var(--color-paper);
		--bg: var(--color-danger);
		--edge: transparent;
	}

	.sm {
		gap: 0.375rem;
		min-height: 2.25rem;
		padding: 0.375rem 0.75rem;
		border-radius: var(--radius-sm);
		font-size: 0.875rem;
	}

	/* Small to the eye, a finger's size to the touch (2.75rem), without
	   moving anything around it. */
	.sm {
		position: relative;
	}

	.sm::after {
		content: '';
		position: absolute;
		inset: -0.25rem;
	}

	.icon-only {
		padding: 0;
		width: 2.75rem;
	}

	.sm.icon-only {
		min-width: 2.25rem;
		width: 2.25rem;
	}

	.block {
		width: 100%;
	}

	.button:disabled,
	.button[aria-disabled='true'] {
		opacity: 0.45;
		cursor: default;
	}

	.button[aria-busy='true'] {
		cursor: progress;
	}

	/* In the bichig site: a tall tab, a thumb wide, the word in its column. */
	.upright {
		flex-direction: column;
		gap: 0.625rem;
		padding: 1rem 0.625rem;
		font-size: 1.0625rem;
		font-weight: 400;
		line-height: 1.4;
	}

	.upright :global(.mongol) {
		--leading: 1.4;
	}

	.upright.sm {
		padding: 0.75rem 0.5rem;
		font-size: 0.9375rem;
	}

	.upright.icon-only {
		padding: 0;
		height: 2.75rem;
	}

	.upright.block {
		width: auto;
		height: 100%;
	}
</style>
