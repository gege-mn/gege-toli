<script lang="ts">
	// A yes or no. Its box comes first, then its words: beside it across, under
	// it in a column in the bichig site.
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import Text from './Text.svelte';
	import { ownWords } from './validity.ts';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		checked?: boolean;
		name?: string;
		value?: string;
		hint?: Label;
		error?: Label;
		id?: string;
		class?: string;
	} & Omit<HTMLInputAttributes, 'type' | 'checked' | 'class' | 'id' | 'value'>;

	let {
		label,
		checked = $bindable(false),
		name,
		value,
		hint,
		error,
		id: given,
		class: className,
		...rest
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const vertical = isVertical();
	let own = $state<Label>();
	const problem = $derived(error ?? own);
	const describedby = $derived(
		[hint && `${id}-hint`, problem && `${id}-error`].filter(Boolean).join(' ') || undefined
	);
</script>

<div class={['checkbox', vertical && 'upright', className]}>
	<!-- A label of its own around the box, with no words, so the larger touch
	     target below toggles it: an input draws no ::after in every browser. -->
	<label class="box" for={id}>
		<input
			{...rest}
			{id}
			type="checkbox"
			{name}
			{value}
			bind:checked
			{@attach ownWords((text) => (own = text))}
			aria-describedby={describedby}
			aria-invalid={problem ? true : undefined}
		/>
		<Icon name="done" size={16} />
	</label>
	<span class="words">
		<label for={id}><Text of={label} /></label>
		{#if hint}<span id="{id}-hint" class="hint"><Text of={hint} /></span>{/if}
		{#if problem}<span id="{id}-error" class="error"><Text of={problem} /></span>{/if}
	</span>
</div>

<style>
	.checkbox {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.box {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: 1.375rem;
		height: 1.375rem;
		margin-top: 0.0625rem;
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		border: 1.5px solid var(--color-edge);
		border-radius: 0.375rem;
		background: var(--color-sheet);
		appearance: none;
		cursor: pointer;
		transition:
			background-color 0.15s,
			border-color 0.15s;
	}

	/* A touch target as large as a finger, without moving anything. */
	.box::after {
		content: '';
		position: absolute;
		inset: -0.6875rem;
		cursor: pointer;
	}

	.box:hover input:not(:disabled) {
		border-color: var(--color-acc);
	}

	input:checked {
		border-color: var(--color-acc-fill);
		background: var(--color-acc-fill);
	}

	input:focus-visible {
		outline-offset: 2px;
		border-radius: 0.375rem;
	}

	input[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	input:disabled {
		opacity: 0.45;
		cursor: default;
	}

	.box :global(svg) {
		position: relative;
		color: var(--color-on-acc);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.15s;
	}

	input:checked + :global(svg) {
		opacity: 1;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.words label {
		cursor: pointer;
		font-size: 1rem;
		line-height: 1.45;
	}

	.hint {
		color: var(--color-dim);
		font-size: 0.875rem;
	}

	.error {
		color: var(--color-danger);
		font-size: 0.875rem;
	}

	/* In columns: the box at the top, the words down under it. */
	.upright {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
	}

	.upright .words {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
	}

	/* The box above it, and what a form has over both. */
	.checkbox.upright :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--form-room, var(--room, 100vh)) - 6rem);
	}
</style>
