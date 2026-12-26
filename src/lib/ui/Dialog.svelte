<script lang="ts">
	// A dialog over the page, so nothing under it moves. Escape closes it, and so does a press on
	// the dim around it, only if the press began there (a drag-select that ends outside must not
	// close it). What it holds scrolls down between its title and its actions, which stay; on the
	// bichig site the title stands down its left. A large one takes the whole of a phone.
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
		/** The buttons at its foot. */
		actions?: Snippet;
		size?: 'sm' | 'md' | 'lg';
		class?: string;
	};

	let {
		open = $bindable(false),
		title,
		children,
		actions,
		size = 'md',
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
	onclose={() => (open = false)}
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
		--pad: 1.5rem;
		width: min(32rem, calc(100vw - 2rem));
		max-width: none;
		max-height: calc(100dvh - 2rem);
		margin: auto;
		padding: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-lg);
		background: var(--color-paper);
		color: var(--color-ink);
		overflow: hidden;
		overscroll-behavior: contain;
	}

	.sm {
		width: min(24rem, calc(100vw - 2rem));
	}

	.lg {
		width: min(43rem, calc(100vw - 2rem));
	}

	.dialog::backdrop {
		background: var(--color-scrim);
	}

	.dialog[open] {
		display: flex;
		animation: rise 0.18s var(--ease-reveal);
	}

	@keyframes rise {
		from {
			opacity: 0;
			translate: 0 0.5rem;
		}
	}

	.frame {
		display: grid;
		flex: 1;
		grid-template:
			'title close' auto 'body body' minmax(0, 1fr) 'actions actions' auto /
			minmax(0, 1fr) auto;
		min-width: 0;
		padding: 1.25rem var(--pad) var(--pad);
	}

	h2 {
		--weight: var(--bold);
		grid-area: title;
		margin: 0;
		font-size: 1.375rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.3;
	}

	.frame > :global(.close) {
		grid-area: close;
		align-self: start;
		margin: -0.1875rem -0.5rem 0 0.5rem;
	}

	/* It scrolls to the dialog's own edges, so nothing in it is cut short of them. */
	.body {
		grid-area: body;
		min-width: 0;
		margin-inline: calc(-1 * var(--pad));
		padding: 1rem var(--pad) 0.25rem;
		overflow: hidden auto;
		overscroll-behavior: contain;
		line-height: 1.55;
	}

	footer {
		grid-area: actions;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.75rem;
		padding-top: 1.25rem;
	}

	.upright .frame {
		grid-template:
			'title body close' minmax(0, 1fr) 'title actions actions' auto / auto
			minmax(0, 1fr) auto;
	}

	.upright h2 {
		--down: min(20rem, calc(100dvh - 5rem));
		margin-right: 0.5rem;
		font-size: 1.5rem;
		letter-spacing: 0;
	}

	.upright .body {
		--down: min(18rem, calc(100dvh - 9rem));
		margin-inline: 0;
		padding: 0.125rem 0.25rem 0.25rem;
		font-size: 1.1875rem;
	}

	.upright .body :global(.mongol) {
		--leading: 1.4;
	}

	@media (width < 40rem) {
		.dialog {
			--pad: 1rem;
		}

		.lg {
			width: 100vw;
			height: 100dvh;
			max-height: none;
			border: 0;
			border-radius: 0;
		}

		.lg .frame {
			padding-bottom: max(1rem, env(safe-area-inset-bottom));
		}

		/* What it holds has the width, and says itself what it is: the title is read out. */
		.upright.lg .frame {
			grid-template: 'close' auto 'body' minmax(0, 1fr) 'actions' auto / minmax(0, 1fr);
			padding-top: 0.75rem;
		}

		.upright.lg h2 {
			position: absolute;
			clip-path: inset(50%);
		}

		.upright.lg .frame > :global(.close) {
			justify-self: end;
		}

		.upright.lg .body {
			margin-inline: calc(-1 * var(--pad));
			padding-inline: var(--pad);
		}
	}

	/* A phone on its side: the actions beside the title, so what it holds has the height. */
	@media (height < 34rem) and (width >= 34rem) {
		.dialog:not(.upright) .frame {
			grid-template:
				'title actions close' auto 'body body body' minmax(0, 1fr) / minmax(0, 1fr)
				auto auto;
			padding-top: 0.75rem;
		}

		.dialog:not(.upright) h2 {
			align-self: center;
		}

		.dialog:not(.upright) footer {
			padding-top: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dialog[open] {
			animation: none;
		}
	}
</style>
