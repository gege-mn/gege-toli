<script lang="ts">
	// A yes or no: its box, then its words, beside it across and down under it on the bichig site.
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
		{#if problem}
			<span id="{id}-error" class="error">
				<Icon name="error" size={18} />
				<Text of={problem} />
			</span>
		{/if}
	</span>
</div>

<style>
	.checkbox {
		display: flex;
		align-items: flex-start;
		gap: 0.625rem;
	}

	.box {
		position: relative;
		display: grid;
		flex: none;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		margin-top: 0.125rem;
	}

	input {
		position: absolute;
		inset: 0;
		margin: 0;
		border: 1px solid var(--color-edge);
		border-radius: 0.25rem;
		background: none;
		appearance: none;
		cursor: pointer;
	}

	/* A touch target as large as a finger, without moving anything. */
	.box::after {
		content: '';
		position: absolute;
		inset: -0.75rem;
		cursor: pointer;
	}

	.box:hover input:not(:disabled) {
		border-color: var(--color-ink);
	}

	input:checked {
		border-color: var(--color-acc-fill);
		background: var(--color-acc-fill);
	}

	input[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	input:focus-visible {
		outline-offset: 2px;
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
	}

	input:checked + :global(svg) {
		opacity: 1;
	}

	.words {
		display: grid;
		gap: 0.25rem;
		min-width: 0;
		line-height: 1.45;
	}

	.words label {
		cursor: pointer;
	}

	.hint {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	.error {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
		color: var(--color-danger);
		font-size: 0.9375rem;
	}

	.error :global(svg) {
		margin-top: 0.125rem;
	}

	.upright {
		flex-direction: column;
	}

	.upright .words {
		--down: 14rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 0.5rem;
		font-size: 1.1875rem;
	}

	.upright .words :global(.mongol) {
		--leading: 1.35;
	}

	.upright :is(.hint, .error) {
		--down: 12.5rem;
		font-size: 1.0625rem;
	}
</style>
