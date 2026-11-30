<script lang="ts">
	// The frame of a form control: its label, a hint and an error, tied to the
	// control for screen readers. Across, they stack above and under it; in the
	// bichig site the label stands in a column before the control and the hint
	// and the error after it, or under it where it is one flat box and the
	// window is tall (`flat`). Used by TextField, TextArea, Select and the like.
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
		/** One flat box to type in: in the bichig site its notes stand under it. */
		flat?: boolean;
		children: Snippet<[{ describedby: string | undefined; invalid: boolean }]>;
		class?: string;
	};

	let {
		id,
		label,
		hint,
		error,
		optional = false,
		group = false,
		flat = false,
		children,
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

{#snippet notes()}
	{#if hint || error}
		<div class="notes">
			{#if hint}<p id="{id}-hint" class="hint"><Text of={hint} /></p>{/if}
			{#if error}
				<p id="{id}-error" class="error">
					<Icon name="error" size={16} />
					<Text of={error} />
				</p>
			{/if}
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
		<div class="control">{@render children({ describedby, invalid: !!error })}</div>
		{@render notes()}
	</fieldset>
{:else}
	<div class={['field', vertical && 'upright', flat && 'flat', className]}>
		<label class="label" for={id}>{@render title()}</label>
		<div class="control">{@render children({ describedby, invalid: !!error })}</div>
		{@render notes()}
	</div>
{/if}

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.label {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		padding: 0;
		color: var(--color-ink);
		font-size: 0.9375rem;
		font-weight: 500;
	}

	/* A legend stands outside its fieldset's flex, so the gap passes it by. */
	.field:not(.upright) > legend {
		margin-bottom: 0.375rem;
	}

	.label :global(.optional) {
		color: var(--color-dim);
		font-size: 0.8125rem;
		font-weight: 400;
	}

	.control {
		display: flex;
		min-width: 0;
	}

	.notes {
		display: contents;
	}

	.hint,
	.error {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.45;
	}

	.hint {
		color: var(--color-dim);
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

	/* In columns: the label, the control, then the notes, left to right. */
	.upright {
		flex-direction: row;
		align-items: flex-start;
		gap: 0.75rem;
		max-height: 100%;
	}

	.upright .label {
		flex-direction: column;
		align-items: center;
		gap: 0.375rem;
		font-size: 1.0625rem;
		font-weight: 400;
	}

	/* The field's own height is not fixed, so a percentage caps nothing: the
	   canvas's room does, less the most a field starts below the bar. It
	   outranks a page's cap for all its columns, which knows nothing of where
	   a field starts. A form that gives each field less says so in `--form-room`. */
	.field.upright :global(.mongol) {
		--leading: 1.5;
		max-height: calc(var(--form-room, calc(var(--room, 100vh) - 3.5rem)));
	}

	.upright .hint,
	.upright .error {
		flex-direction: column;
		align-items: center;
		max-height: 100%;
		font-size: 0.9375rem;
	}

	/* What is wrong stands next to what it is about, the hint after it. */
	.upright .error {
		order: 1;
	}

	.upright .hint {
		order: 2;
	}

	.upright .error :global(svg) {
		margin: 0;
	}

	@media (height >= 40rem) {
		.flat.upright {
			display: grid;
			grid-template-columns: auto auto;
			gap: 0.75rem;
		}

		/* What may be left empty is said beside the name, not under it: the box
		   next to them is one line tall. */
		.flat.upright .label {
			flex-direction: row;
			grid-row: 1 / span 2;
			align-items: flex-start;
			gap: 0.125rem;
		}

		.flat.upright .control {
			align-self: start;
		}

		.flat.upright .notes {
			display: flex;
			grid-column: 2;
			align-items: flex-start;
			gap: 0.5rem;
		}

		/* The whole box fits in a phone beside its label. */
		@media (width < 40rem) {
			.flat.upright .control {
				max-width: calc(100vw - var(--rail, 0px) - 7rem);
			}
		}

		/* Under the box, and what a form has over both. */
		.flat.upright .notes :global(.mongol) {
			max-height: calc(var(--form-room, calc(var(--room, 100vh) - 3rem)) - 8rem);
		}
	}

	/* A legend will not sit in a flex row; this one does as it is told. */
	fieldset.upright > legend {
		float: left;
	}
</style>
