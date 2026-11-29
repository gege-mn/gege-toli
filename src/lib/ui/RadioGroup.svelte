<script lang="ts" generics="T extends string">
	// One choice from a few, each with the words that explain it: a fieldset of
	// radios, laid out as cards. Across they stack down the page; in the bichig
	// site they stand side by side, each a column with its circle at the top.
	// Plain radios, so the choice posts with the form without JavaScript.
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
		id: given,
		class: className
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const vertical = isVertical();
</script>

<Field {id} {label} {hint} {error} group class={className}>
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
				</label>
			{/each}
		</div>
	{/snippet}
</Field>

<style>
	.choices {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		width: 100%;
	}

	.choice {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 0.875rem 1rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		cursor: pointer;
		transition:
			border-color 0.15s,
			background-color 0.15s;
	}

	.choice:hover {
		border-color: color-mix(in srgb, var(--color-ink) 35%, transparent);
	}

	.choice:has(input:checked) {
		border-color: var(--color-acc);
		background: color-mix(in srgb, var(--color-acc) 6%, var(--color-sheet));
	}

	.choice:has(input:disabled) {
		opacity: 0.45;
		cursor: default;
	}

	.invalid .choice {
		border-color: var(--color-danger);
	}

	input {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		margin: 0.125rem 0 0;
		accent-color: var(--color-acc-fill);
		cursor: inherit;
	}

	input:focus-visible {
		outline-offset: 2px;
		border-radius: 999px;
	}

	.words {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.name {
		font-size: 1rem;
		font-weight: 500;
	}

	.hint {
		color: var(--color-dim);
		font-size: 0.875rem;
		line-height: 1.45;
	}

	/* In columns: the cards side by side, each read from its circle down. */
	.upright {
		flex-direction: row;
		align-items: stretch;
		width: auto;
		max-height: 100%;
	}

	.upright .choice {
		flex-direction: column;
		align-items: center;
		padding: 1rem 0.75rem;
	}

	.upright .words {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.upright .name {
		font-weight: 400;
		font-size: 1.0625rem;
	}

	.upright .hint {
		font-size: 0.9375rem;
	}

	/* Under its circle and inside its card. */
	.choices.upright .choice :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--form-room, var(--room, 100vh)) - 5.5rem);
	}
</style>
