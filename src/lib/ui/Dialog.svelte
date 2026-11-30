<script lang="ts">
	// A dialog over the page, so nothing under it moves. Escape closes it, and so
	// does a press on the dim around it, only if the press began there (a
	// drag-select that ends outside must not close it). It is as large as what it
	// holds, up to the window; then what it holds scrolls, its title, its close
	// button and its actions staying where they are. In the bichig site its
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
		width: min(32rem, calc(100vw - 2rem));
		max-height: calc(100dvh - 2rem);
		margin: auto;
		padding: 0;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
		color: var(--color-ink);
		overflow: hidden;
		overscroll-behavior: contain;
	}

	.dialog[open] {
		display: flex;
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
		--pad: 1.5rem;
		position: relative;
		display: grid;
		flex: 1;
		grid-template-areas: 'title' 'body' 'actions';
		grid-template-rows: auto minmax(0, 1fr) auto;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		min-width: 0;
		padding: 1.25rem var(--pad) var(--pad);
	}

	.frame:not(:has(> footer)) {
		row-gap: 0;
	}

	.frame:not(:has(> footer)) > .body {
		margin-top: 1rem;
	}

	.frame > :global(.close) {
		position: absolute;
		top: 0.75rem;
		right: 0.75rem;
		z-index: 1;
	}

	h2 {
		grid-area: title;
		margin: 0.25rem 2.5rem 0 0;
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1.3;
	}

	/* Scrolls to the dialog's own edges, so nothing in it is cut short of them. */
	.body {
		grid-area: body;
		position: relative;
		min-width: 0;
		margin-inline: calc(-1 * var(--pad));
		padding-inline: var(--pad);
		overflow: hidden auto;
		overscroll-behavior: contain;
		font-size: 1rem;
		line-height: 1.55;
		/* A shade at an edge it goes on past, which what comes with the text covers
		   once the edge is reached. */
		background:
			linear-gradient(var(--color-sheet) 40%, transparent) top / 100% 2rem no-repeat local,
			linear-gradient(to top, var(--color-sheet) 40%, transparent) bottom / 100% 2rem no-repeat
				local,
			linear-gradient(var(--shade), transparent) top / 100% 0.75rem no-repeat scroll,
			linear-gradient(to top, var(--shade), transparent) bottom / 100% 0.75rem no-repeat scroll;
		--shade: color-mix(in srgb, var(--color-ink) 16%, transparent);
	}

	footer {
		grid-area: actions;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.5rem;
	}

	@media (width < 30rem) {
		.frame {
			--pad: 1rem;
			padding-top: 1rem;
		}
	}

	/* A phone on its side: the actions beside the title, so what it holds has
	   the height. */
	@media (height < 34rem) and (width >= 34rem) {
		.dialog:not(.upright) .frame {
			grid-template-areas: 'title actions' 'body body';
			grid-template-rows: auto minmax(0, 1fr);
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.75rem;
			padding-top: 0.75rem;
		}

		.dialog:not(.upright) footer {
			margin-right: 2.5rem;
		}

		.dialog:not(.upright) h2 {
			align-self: center;
			margin: 0;
		}
	}

	/* In columns: as wide as its columns and as tall as it needs to be, the
	   title first, then the words, then the buttons under the close button. */
	.upright {
		--room: min(21rem, calc(100dvh - 5rem));
		width: fit-content;
		max-width: calc(100vw - 2rem);
	}

	.upright .frame {
		grid-template-areas: 'title body actions';
		grid-template-rows: minmax(0, var(--room));
		grid-template-columns: auto minmax(0, auto) minmax(1.25rem, auto);
		padding: 1.5rem;
	}

	.upright .frame > :global(.close) {
		right: 1.25rem;
	}

	.upright h2 {
		margin: 0;
		max-height: 100%;
		font-size: 1.375rem;
		font-weight: 400;
	}

	.upright :global(.mongol) {
		--leading: 1.5;
		max-height: var(--room);
	}

	.upright .body {
		display: flex;
		gap: 1rem;
		margin-inline: 0;
		padding-inline: 0;
		overflow: auto hidden;
		background:
			linear-gradient(to right, var(--color-sheet) 40%, transparent) left / 2rem 100% no-repeat
				local,
			linear-gradient(to left, var(--color-sheet) 40%, transparent) right / 2rem 100% no-repeat
				local,
			linear-gradient(to right, var(--shade), transparent) left / 0.75rem 100% no-repeat scroll,
			linear-gradient(to left, var(--shade), transparent) right / 0.75rem 100% no-repeat scroll;
	}

	.upright footer {
		flex-direction: column;
		flex-wrap: nowrap;
		align-items: center;
		justify-content: flex-end;
		min-width: 2.25rem;
		padding-top: 3rem;
	}

	/* A phone held upright: the title's column and what it holds, and the
	   actions at the foot, under what they act on. */
	@media (width < 40rem) and (height >= 34rem) {
		.upright {
			--room: min(40rem, calc(100dvh - 5rem));
		}

		.upright .frame {
			--pad: 1rem;
			grid-template-areas: 'title body' 'actions actions';
			grid-template-rows: minmax(0, 1fr) auto;
			grid-template-columns: auto minmax(0, 1fr);
			gap: 0.75rem;
			padding: 1rem;
		}

		.upright .frame > :global(.close) {
			top: 0.875rem;
			right: 0.875rem;
		}

		.upright footer {
			flex-direction: row;
			align-items: flex-end;
			padding: 0;
		}

		/* The room a focused field's ring takes. */
		.upright .body {
			margin: -0.25rem;
			padding: 0.25rem;
			overflow: hidden auto;
			background:
				linear-gradient(var(--color-sheet) 40%, transparent) top / 100% 2rem no-repeat local,
				linear-gradient(to top, var(--color-sheet) 40%, transparent) bottom / 100% 2rem no-repeat
					local,
				linear-gradient(var(--shade), transparent) top / 100% 0.75rem no-repeat scroll,
				linear-gradient(to top, var(--shade), transparent) bottom / 100% 0.75rem no-repeat scroll;
		}
	}

	/* The smallest phone: the title is read out, and its column goes to what it names. */
	@media (width < 22.5rem) and (height >= 34rem) {
		.upright.lg .frame {
			grid-template-areas: 'body' 'actions';
			grid-template-columns: minmax(0, 1fr);
		}

		.upright.lg h2 {
			position: absolute;
			clip-path: inset(50%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dialog[open] {
			animation: none;
		}
	}
</style>
