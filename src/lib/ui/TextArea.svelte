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
		id: given,
		class: className,
		...rest
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const bichig = $derived(script === 'bichig');
	let own = $state<Label>();
</script>

<Field {id} {label} {hint} error={error ?? own} {optional} flat={!bichig} class={className}>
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
		width: 100%;
		min-width: min(16rem, 100%);
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.5;
		resize: vertical;
		transition: border-color 0.18s;
	}

	/* The gap between columns. Set here, not through `--leading`: this block is
	   not layered, so its line-height above would win over the utility's. */
	.area.mongol {
		line-height: 1.9;
		min-width: 6rem;
		max-height: 100%;
		padding: 0.875rem 0.625rem;
		font-family: var(--font-mongol);
		font-size: 1.125rem;
		resize: horizontal;
	}

	.area::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	.area:hover {
		border-color: color-mix(in srgb, var(--color-ink) 75%, transparent);
	}

	.area:focus-visible {
		border-color: var(--color-acc);
		outline-offset: 0;
		border-radius: var(--radius-md);
	}

	.area[aria-invalid='true'] {
		border-color: var(--color-danger);
	}
</style>
