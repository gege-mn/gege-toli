<script lang="ts">
	// The frame of a form control: its label, a hint and an error, tied to the control for screen
	// readers. Across they stand over and under it. On the bichig site a field is one box as tall as
	// its label, which stands in a strip at the box's left, what is typed large at its right, and the
	// hint and the error in short columns under it. A set of choices has no box: its label stands at
	// their left.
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
		/** What it asks stands over it already, as the title of its panel: the label is only read out. */
		titled?: boolean;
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
		titled = false,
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
		class={['field', vertical && 'upright', titled && 'titled', className]}
		aria-describedby={describedby}
		data-wrong={error ? '' : undefined}
	>
		<legend class={titled ? 'vh' : 'label'}>{@render title()}</legend>
		{@render rest()}
	</fieldset>
{:else}
	<div class={['field', vertical && 'upright framed', titled && 'titled', className]}>
		<label id="{id}-label" class={titled ? 'vh' : 'label'} for={id}>{@render title()}</label>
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

	.upright.titled {
		grid-template-columns: minmax(0, 1fr);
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

	/* The label's strip and what is typed, under one edge, which lights up as a whole. */
	.framed {
		--tall: var(--field, 5.25rem);
		gap: 0;
	}

	.framed::before {
		content: '';
		z-index: 1;
		grid-area: 1 / 1 / 2 / 3;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		pointer-events: none;
		transition: border-color 0.15s;
	}

	.framed:hover::before {
		border-color: var(--color-ink);
	}

	.framed:has(> .control :global(:is([aria-invalid='true'], [data-wrong])))::before {
		border-color: var(--color-danger);
	}

	.framed:has(> .control :global(:focus-visible))::before {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
	}

	.framed .label {
		--down: calc(var(--tall) - 1.25rem);
		grid-area: 1 / 1;
		align-self: stretch;
		justify-content: center;
		min-width: 3.5rem;
		padding: 0.625rem 0.5rem;
		border-radius: var(--radius-md) 0 0 var(--radius-md);
		background: var(--color-wash);
		font-size: 1.125rem;
		cursor: text;
	}

	.framed .control {
		grid-area: 1 / 2;
		display: grid;
	}

	.framed .control :global(:is(input:not([type='radio']), textarea)) {
		min-height: var(--tall);
		border: 0;
		border-radius: 0 var(--radius-md) var(--radius-md) 0;
		outline: 0;
	}

	.framed .control :global(input:not([type='radio'])) {
		height: 100%;
		padding-inline: 1rem;
		font-size: 1.375rem;
	}

	/* A date with its time is long for a box that holds its label too. */
	.framed .control :global(input[type='datetime-local']:not([type='radio'])) {
		padding-inline: 0.625rem 0.375rem;
		font-size: 1rem;
	}

	.framed .control :global(textarea) {
		padding: 0.875rem 1rem;
		font-size: 1.125rem;
	}

	.framed .under {
		grid-area: 2 / 1 / 3 / 3;
		padding-top: 0.625rem;
	}

	.framed.titled .control {
		grid-area: 1 / 1 / 2 / 3;
	}

	.framed.titled .control :global(:is(input, textarea)) {
		border-radius: var(--radius-md);
	}

	.upright .under {
		--down: var(--under, 4.75rem);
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
</style>
