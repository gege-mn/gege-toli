<script lang="ts">
	// A line of text to type. It lies flat in both modes, since what is typed in
	// it is Cyrillic or Latin; for bichig, use a TextArea with `script="bichig"`.
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Field from './Field.svelte';
	import { ownWords } from './validity.ts';
	import type { Label } from './words.ts';

	type Props = {
		label: Label;
		value?: string;
		name?: string;
		type?: 'text' | 'email' | 'search' | 'url' | 'tel' | 'password' | 'number' | 'datetime-local';
		hint?: Label;
		error?: Label;
		optional?: boolean;
		id?: string;
		class?: string;
	} & Omit<HTMLInputAttributes, 'type' | 'value' | 'class' | 'id'>;

	let {
		label,
		value = $bindable(''),
		name,
		type = 'text',
		hint,
		error,
		optional = false,
		id: given,
		class: className,
		...rest
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	let own = $state<Label>();
</script>

<Field {id} {label} {hint} error={error ?? own} {optional} flat class={className}>
	{#snippet children({ describedby, invalid })}
		<input
			{...rest}
			{id}
			{name}
			{type}
			class="input"
			bind:value
			{@attach ownWords((text) => (own = text))}
			aria-describedby={describedby}
			aria-invalid={invalid || undefined}
		/>
	{/snippet}
</Field>

<style>
	.input {
		width: 100%;
		min-width: min(16rem, 100%);
		min-height: 2.875rem;
		padding: 0.625rem 0.875rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		color: var(--color-ink);
		/* 16px or more, or iOS zooms the page in when it is focused. */
		font: inherit;
		font-size: 1rem;
		line-height: 1.4;
		transition: border-color 0.18s;
	}

	.input::placeholder {
		color: var(--color-dim);
		opacity: 1;
	}

	.input:hover {
		border-color: color-mix(in srgb, var(--color-ink) 75%, transparent);
	}

	.input:focus-visible {
		border-color: var(--color-acc);
		outline-offset: 0;
		border-radius: var(--radius-md);
	}

	.input[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	.input:disabled {
		opacity: 0.55;
	}
</style>
