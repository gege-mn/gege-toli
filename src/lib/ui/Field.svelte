<script lang="ts">
	// The frame of a form control: its label, a hint and an error, tied to the control for screen
	// readers. Across they stand over and under it; on the bichig site the label stands in a column
	// at its left, and the hint and the error in short columns under it.
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		/** The control's id; the hint and the error take ids from it. */
		id: string;
		label: Label;
		hint?: Label;
		/** What is wrong with what was entered. */
		error?: Label;
		/** Marks the field as one that may be left empty. */
		optional?: boolean;
		/** A set of choices (radios, checkboxes): a fieldset with a legend. */
		group?: boolean;
		children: Snippet<[{ describedby: string | undefined; invalid: boolean }]>;
		/** What can be done with it, after its hint: a list's next field. */
		after?: Snippet;
		class?: string;
	};

	let {
		id,
		label,
		hint,
		error,
		optional = false,
		group = false,
		children,
		after,
		class: className
	}: Props = $props();

	const vertical = isVertical();
	const describedby = $derived(
		[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
	);
</script>

{#snippet title()}
	<Text of={label} class="name" />
	{#if optional}<Text of={m.optional} class="optional" />{/if}
{/snippet}

{#snippet rest()}
	<div class="control">{@render children({ describedby, invalid: !!error })}</div>
	{#if hint || error || after}
		<div class="under">
			{#if hint || error}
				<div class="notes">
					{#if hint}<p id="{id}-hint" class="hint"><Text of={hint} /></p>{/if}
					{#if error}
						<p id="{id}-error" class="error">
							<Icon name="error" size={18} />
							<Text of={error} />
						</p>
					{/if}
				</div>
			{/if}
			{@render after?.()}
		</div>
	{/if}
{/snippet}

{#if group}
	<fieldset
		class={['field', vertical && 'upright', className]}
		aria-describedby={describedby}
		data-wrong={error ? '' : undefined}
	>
		<legend class="label">{@render title()}</legend>
		{@render rest()}
	</fieldset>
{:else}
	<div class={['field', vertical && 'upright', className]}>
		<label class="label" for={id}>{@render title()}</label>
		{@render rest()}
	</div>
{/if}

<style>
	.field {
		display: grid;
		gap: 0.375rem;
		align-content: start;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.label {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.5rem;
		padding: 0;
		font-size: 0.9375rem;
		font-weight: 500;
		line-height: 1.45;
	}

	/* A legend is laid out with the rest of its fieldset only once it floats. */
	legend {
		float: left;
	}

	.label :global(.optional) {
		color: var(--color-dim);
		font-size: 0.875rem;
		font-weight: 400;
	}

	.control {
		min-width: 0;
	}

	/* What is wrong stands where the hint stood, so nothing under the field moves. */
	.notes {
		display: grid;
	}

	.notes p {
		grid-area: 1 / 1;
		margin: 0;
		font-size: 0.9375rem;
		line-height: 1.45;
		text-wrap: pretty;
	}

	.hint {
		color: var(--color-dim);
	}

	.notes:has(.error) .hint {
		visibility: hidden;
	}

	.error {
		display: flex;
		align-items: flex-start;
		gap: 0.375rem;
		color: var(--color-danger);
	}

	.error :global(svg) {
		margin-top: 0.125rem;
	}

	.upright {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.5rem 0.75rem;
	}

	.upright .label {
		--down: 9rem;
		grid-row: 1 / span 2;
		flex-wrap: nowrap;
		align-items: flex-start;
		align-self: start;
		gap: 0.125rem;
		font-size: 1.1875rem;
	}

	.upright .label :global(.mongol) {
		--leading: 1.3;
	}

	.upright .label :global(.optional) {
		font-size: 1rem;
	}

	.upright .under {
		--down: 7.5rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
	}

	.upright .notes p {
		font-size: 1.0625rem;
	}

	.upright .notes :global(.mongol) {
		--leading: 1.4;
	}

	@media (width < 24rem) {
		.upright .under {
			--down: 10rem;
		}
	}
</style>
