<script lang="ts" generics="T extends string">
	// One choice from a few, or from many in groups. Across it is the browser's own select; on the
	// bichig site, whose words cannot stand in a select's list, they are all in sight, as columns
	// side by side.
	import { isVertical } from '#lib/shell/locale.ts';
	import Field from './Field.svelte';
	import Icon from './Icon.svelte';
	import Segments from './Segments.svelte';
	import { shown, type Choice, type ChoiceGroup, type Label } from './words.ts';

	type Props = {
		label: Label;
		options: readonly Choice<T>[];
		/** More to choose from, after `options`. */
		groups?: readonly ChoiceGroup<T>[];
		value?: T;
		name?: string;
		hint?: Label;
		error?: Label;
		optional?: boolean;
		required?: boolean;
		disabled?: boolean;
		onchange?: (value: T) => void;
		id?: string;
		class?: string;
	};

	let {
		label,
		options,
		groups = [],
		value = $bindable(),
		name,
		hint,
		error,
		optional = false,
		required = false,
		disabled = false,
		onchange,
		id: given,
		class: className
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const vertical = isVertical();

	function pick(raw: string) {
		const all = [...options, ...groups.flatMap((group) => group.options)];
		const option = all.find((option) => option.value === raw);
		if (!option) return;
		value = option.value;
		onchange?.(option.value);
	}
</script>

{#snippet choices(list: readonly Choice<T>[])}
	{#each list as option (option.value)}
		<option value={option.value} selected={option.value === value}>{shown(option.label)}</option>
	{/each}
{/snippet}

{#if vertical}
	<Field {id} {label} {hint} {error} {optional} group class={className}>
		<Segments
			{id}
			{options}
			{groups}
			bind:value
			{name}
			{required}
			{disabled}
			{onchange}
			--down="10rem"
		/>
	</Field>
{:else}
	<Field {id} {label} {hint} {error} {optional} class={className}>
		{#snippet children({ describedby, invalid })}
			<span class="select">
				<select
					{id}
					{name}
					{required}
					{disabled}
					aria-describedby={describedby}
					aria-invalid={invalid || undefined}
					onchange={(event) => pick(event.currentTarget.value)}
				>
					{#if value === undefined}<option value="" selected disabled hidden></option>{/if}
					{@render choices(options)}
					{#each groups as group, i (i)}
						<optgroup label={shown(group.label)}>{@render choices(group.options)}</optgroup>
					{/each}
				</select>
				<Icon name="chevron-down" size={18} />
			</span>
		{/snippet}
	</Field>
{/if}

<style>
	.select {
		position: relative;
		display: block;
		min-width: min(14rem, 100%);
	}

	select {
		display: block;
		width: 100%;
		height: 2.75rem;
		padding: 0 2.5rem 0 0.75rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-sm);
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1.0625rem;
		appearance: none;
		cursor: pointer;
		transition: border-color 0.15s;
	}

	/* The list a browser draws takes its ground from here, and its words the ink above. */
	option,
	optgroup {
		background: var(--color-sheet);
	}

	select:hover {
		border-color: var(--color-ink);
	}

	select[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	select:focus-visible {
		border-color: var(--color-acc);
		outline: 1px solid var(--color-acc);
		outline-offset: 0;
	}

	.select :global(svg) {
		position: absolute;
		top: 50%;
		right: 0.75rem;
		translate: 0 -50%;
		color: var(--color-dim);
		pointer-events: none;
	}
</style>
