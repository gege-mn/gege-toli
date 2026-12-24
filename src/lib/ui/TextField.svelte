<script lang="ts">
	// A line of text to type. It lies flat in both modes, since what is typed in
	// it is Cyrillic or Latin; for bichig, use a TextArea with `script="bichig"`.
	import type { HTMLInputAttributes } from 'svelte/elements';
	import Field from './Field.svelte';
	import Input from './Input.svelte';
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

<Field {id} {label} {hint} error={error ?? own} {optional} class={className}>
	{#snippet children({ describedby, invalid })}
		<Input
			{...rest}
			{id}
			{name}
			{type}
			{invalid}
			bind:value
			style="min-width: min(14rem, 100%)"
			aria-describedby={describedby}
			{@attach ownWords((text) => (own = text))}
		/>
	{/snippet}
</Field>
