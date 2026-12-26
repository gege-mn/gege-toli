<script lang="ts" generics="T extends string">
	// One choice from a few, each with the words that explain it: a fieldset of radios, a line each
	// across, and on the bichig site a column each, side by side, its circle at the head. Plain
	// radios, so the choice posts with the form without JavaScript.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Field from './Field.svelte';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		name: string;
		options: readonly { value: T; label: Label; hint?: Label }[];
		value?: T;
		hint?: Label;
		error?: Label;
		required?: boolean;
		disabled?: boolean;
		/** The title over it asks the same: the label is only read out. */
		titled?: boolean;
		/** What comes of a choice, as it will look: for the eye only. */
		show?: Snippet<[T]>;
		id?: string;
		class?: string;
	};

	let {
		label,
		name,
		options,
		value = $bindable(),
		hint,
		error,
		required = false,
		disabled = false,
		titled = false,
		show,
		id: given,
		class: className
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const vertical = isVertical();
</script>

<Field {id} {label} {hint} {error} {titled} group class={className}>
	{#snippet children({ invalid })}
		<div class={['choices', vertical && 'upright', invalid && 'invalid']} {id}>
			{#each options as option (option.value)}
				<label class="choice">
					<input
						type="radio"
						{name}
						value={option.value}
						bind:group={value}
						{required}
						{disabled}
						aria-describedby={option.hint ? `${id}-${option.value}-hint` : undefined}
					/>
					<span class="words">
						<span class="name"><Text of={option.label} /></span>
						{#if option.hint}
							<span id="{id}-{option.value}-hint" class="hint"><Text of={option.hint} /></span>
						{/if}
					</span>
					{#if show}<span class="show" aria-hidden="true">{@render show(option.value)}</span>{/if}
				</label>
			{/each}
		</div>
	{/snippet}
</Field>

<style>
	.choices {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}

	.choice {
		display: flex;
		align-items: flex-start;
		gap: 0.625rem;
		padding-block: 0.625rem;
		line-height: 1.45;
		cursor: pointer;
	}

	.choice:has(input:disabled) {
		opacity: 0.45;
		cursor: default;
	}

	input {
		appearance: none;
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: 0.125rem 0 0;
		border: 1px solid var(--color-edge);
		border-radius: 50%;
		background: none;
		cursor: inherit;
	}

	.choice:hover input:not(:disabled) {
		border-color: var(--color-ink);
	}

	.invalid input {
		border-color: var(--color-danger);
	}

	input:checked {
		border: 0.375rem solid var(--color-acc-fill);
	}

	input:focus-visible {
		outline-offset: 2px;
		border-radius: 50%;
	}

	.words {
		display: grid;
		gap: 0.125rem;
		min-width: 0;
	}

	.hint {
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	/* What comes of it at the line's far end, brighter for the one that is chosen, or under it
	   where the line has no room for it. */
	.choice:has(.show) {
		flex-wrap: wrap;
	}

	.show {
		align-self: center;
		min-width: 0;
		margin-left: auto;
		padding-left: 0.5rem;
		color: var(--color-dim);
		font-size: 1.125rem;
		text-align: end;
		overflow-wrap: anywhere;
	}

	.show :global(.mongol) {
		text-align: start;
	}

	.choice:has(input:checked) .show {
		color: var(--color-ink);
	}

	.upright {
		--down: 11rem;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 1.5rem;
	}

	.upright .choice {
		flex-direction: column;
		min-width: 2.75rem;
		padding: 0;
	}

	.upright .words {
		display: flex;
		gap: 0.25rem;
		font-size: 1.1875rem;
	}

	.upright .words :global(.mongol) {
		--leading: 1.35;
	}

	.upright .hint {
		font-size: 1.0625rem;
	}

	/* Its circle at the head of its words, and at their right what comes of it. */
	.upright .choice:has(.show) {
		display: grid;
		grid-template: 'circle show' auto 'words show' 1fr / auto auto;
		gap: 0.625rem 0.75rem;
	}

	.upright .show {
		grid-area: show;
		align-self: start;
		margin: 0;
		padding: 0;
		font-size: 1.375rem;
	}
</style>
