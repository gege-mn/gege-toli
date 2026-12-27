<script lang="ts">
	// Several lines of text. With `script="bichig"` it is written in columns, in
	// either mode, as the script is: `size` is then the length of a column.
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import Field from './Field.svelte';
	import { ownWords } from './validity.ts';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		value?: string;
		name?: string;
		script?: 'bichig' | 'other';
		/** Lines across; ignored for bichig. */
		rows?: number;
		/** For bichig: the length of a column (a CSS length) and the room across. */
		size?: { height: string; width?: string };
		hint?: Label;
		error?: Label;
		optional?: boolean;
		/** What it asks stands over it already: the label is only read out. */
		titled?: boolean;
		id?: string;
		class?: string;
	} & Omit<HTMLTextareaAttributes, 'value' | 'class' | 'id' | 'rows'>;

	let {
		label,
		value = $bindable(''),
		name,
		script = 'other',
		rows = 4,
		size = { height: '14rem', width: '12rem' },
		hint,
		error,
		optional = false,
		titled = false,
		id: given,
		class: className,
		...rest
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const bichig = $derived(script === 'bichig');
	let own = $state<Label>();
</script>

<Field {id} {label} {hint} error={error ?? own} {optional} {titled} class={className}>
	{#snippet children({ describedby, invalid })}
		<textarea
			{...rest}
			{id}
			{name}
			class={['area', bichig && 'mongol']}
			lang={bichig ? 'mn-Mong' : rest.lang}
			rows={bichig ? undefined : rows}
			style:height={bichig ? size.height : undefined}
			style:width={bichig ? size.width : undefined}
			bind:value
			{@attach ownWords((text) => (own = text))}
			aria-describedby={describedby}
			aria-invalid={invalid || undefined}></textarea>
	{/snippet}
</Field>

<style>
	.area {
		display: block;
		width: 100%;
		min-width: min(14rem, 100%);
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1.0625rem;
		line-height: 1.5;
		resize: vertical;
		transition: border-color 0.15s;
	}

	/* The gap between columns. Set here, not through `--leading`: this block is
	   not layered, so its line-height above would win over the utility's. */
	.area.mongol {
		min-width: 6rem;
		max-width: 100%;
		padding: 0.75rem 0.5rem;
		font-family: var(--font-mongol);
		font-size: 1.25rem;
		line-height: 1.6;
		resize: horizontal;
	}

	.area::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	.area:hover {
		border-color: var(--color-ink);
	}

	.area[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	.area:focus-visible {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
		outline-offset: 0;
	}
</style>
