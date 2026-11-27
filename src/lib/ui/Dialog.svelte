<script lang="ts">
	// A dialog over the page, so nothing under it moves. Escape closes it, and so
	// does a press on the dim around it, only if the press began there (a
	// drag-select that ends outside must not close it). In the bichig site its
	// title and words stand in columns, read from the left.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Button from './Button.svelte';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		open?: boolean;
		title: Label;
		children: Snippet;
		/** The buttons at its foot (across) or its far right (in columns). */
		actions?: Snippet;
		size?: 'sm' | 'md' | 'lg';
		onclose?: () => void;
		class?: string;
	};

	let {
		open = $bindable(false),
		title,
		children,
		actions,
		size = 'md',
		onclose,
		class: className
	}: Props = $props();

	const id = $props.id();
	const vertical = isVertical();
	let dialog = $state<HTMLDialogElement>();
	let pressedOutside = false;

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			// The browser focuses the first control, which may be the close
			// button; a field marked `autofocus` is where a dialog begins.
			dialog.querySelector<HTMLElement>('[autofocus]')?.focus();
		} else if (!open && dialog.open) dialog.close();
	});

	const outside = (event: PointerEvent) => event.target === dialog;
</script>

<dialog
	bind:this={dialog}
	class={['dialog', size, vertical && 'upright', className]}
	aria-labelledby="{id}-title"
	onclose={() => {
		open = false;
		onclose?.();
	}}
	onpointerdown={(event) => (pressedOutside = outside(event))}
	onclick={(event) => {
		if (pressedOutside && event.target === dialog) dialog?.close();
		pressedOutside = false;
	}}
>
	<div class="frame">
		<h2 id="{id}-title"><Text of={title} /></h2>
		<Button
			label={m.close}
			icon="close"
			iconOnly
			variant="quiet"
			size="sm"
			class="close"
			onclick={() => dialog?.close()}
		/>
		<div class="body">{@render children()}</div>
		{#if actions}<footer>{@render actions()}</footer>{/if}
	</div>
</dialog>

<style>
	.dialog {
		width: min(32rem, calc(100vw - 2rem));
		max-height: calc(100dvh - 2rem);
		margin: auto;
		padding: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
		color: var(--color-ink);
		overflow: auto;
		overscroll-behavior: contain;
	}

	.sm {
		width: min(24rem, calc(100vw - 2rem));
	}

	.lg {
		width: min(48rem, calc(100vw - 2rem));
	}

	.dialog::backdrop {
		background: var(--color-scrim);
	}

	.dialog[open] {
		animation: rise 0.22s var(--ease-reveal);
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 0.75rem;
		}
	}

	.frame {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding: 1.25rem 1.5rem 1.5rem;
	}

	.frame > :global(.close) {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
	}

	h2 {
		margin: 0.25rem 2.5rem 0 0;
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1.3;
	}

	.body {
		min-width: 0;
		font-size: 1rem;
		line-height: 1.55;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	/* In columns: as tall as the window lets it be, and as wide as its
	   columns; the title first, then the words, then the buttons. */
	.upright {
		width: auto;
		max-width: calc(100vw - 2rem);
		height: min(32rem, calc(100dvh - 2rem));
	}

	.upright .frame {
		flex-direction: row;
		height: 100%;
		padding: 1.5rem 4rem 1.5rem 1.5rem;
	}

	.upright h2 {
		margin: 0;
		max-height: 100%;
		font-size: 1.375rem;
		font-weight: 400;
	}

	.upright :global(.mongol) {
		--leading: 1.5;
		max-height: 100%;
	}

	.upright .body {
		display: flex;
		gap: 1rem;
		max-height: 100%;
	}

	.upright footer {
		flex-direction: column;
		flex-wrap: nowrap;
		justify-content: flex-end;
	}

	@media (prefers-reduced-motion: reduce) {
		.dialog[open] {
			animation: none;
		}
	}
</style>
