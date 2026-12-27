<script lang="ts" generics="T extends string">
	// One choice from a few, or from many in groups. Across it is the browser's own select. On the
	// bichig site, whose words cannot stand in a select's list, a few are all in sight, as columns
	// side by side; of many the chosen one stands in the field, and pressing it opens them all over
	// the page: radios in a popover, so it opens, posts and takes the keyboard without scripts too.
	import { isVertical } from '#lib/shell/locale.ts';
	import Field from './Field.svelte';
	import Icon from './Icon.svelte';
	import Segments from './Segments.svelte';
	import Text from './Text.svelte';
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

	/** How many can be in sight at once. */
	const IN_SIGHT = 7;
	const all = $derived([...options, ...groups.flatMap((group) => group.options)]);
	const many = $derived(all.length > IN_SIGHT);
	const chosen = $derived(all.find((option) => option.value === value));
	let list = $state<HTMLElement>();

	/** The keyboard goes on from the one chosen. */
	function opened(event: ToggleEvent) {
		if (event.newState !== 'open') return;
		const from = list?.querySelector<HTMLElement>('input:checked') ?? list?.querySelector('input');
		from?.focus();
	}

	/** A press has chosen, while the arrow keys, whose clicks are nobody's, are still choosing. */
	function pressed(event: MouseEvent) {
		if (event.detail > 0 && event.target instanceof HTMLInputElement) list?.hidePopover();
	}

	/** Enter takes the one the arrow keys came to, and does not send the form. */
	function taken(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		list?.hidePopover();
	}

	function pick(raw: string) {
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

{#if vertical && many}
	<Field {id} {label} {hint} {error} {optional} class={className} --field="9rem">
		{#snippet children({ describedby, invalid })}
			<button
				type="button"
				{id}
				class="open"
				style:anchor-name="--{id}"
				popovertarget="{id}-list"
				{disabled}
				aria-labelledby="{id}-label {id}"
				aria-describedby={describedby}
				data-wrong={invalid ? '' : undefined}
			>
				{#if chosen}<Text of={chosen.label} />{/if}
				<Icon name="chevron-down" size={18} />
			</button>
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<div
				bind:this={list}
				id="{id}-list"
				class={['list', groups.length === 0 && 'one']}
				style:position-anchor="--{id}"
				popover
				ontoggle={opened}
				onclick={pressed}
				onkeydown={taken}
			>
				<Segments
					{options}
					{groups}
					bind:value
					{label}
					{name}
					{disabled}
					{onchange}
					--down="9rem"
				/>
			</div>
		{/snippet}
	</Field>
{:else if vertical}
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

	/* What is chosen stands in the field, the mark that more can be under it. */
	.open {
		--down: calc(var(--tall) - 2.5rem);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.25rem;
		min-width: 3.5rem;
		min-height: var(--tall);
		padding: 0.625rem 0.875rem;
		border: 0;
		border-radius: 0 var(--radius-md) var(--radius-md) 0;
		background: none;
		color: var(--color-ink);
		font: inherit;
		font-size: 1.1875rem;
		cursor: pointer;
	}

	.open:focus-visible {
		outline: 0;
	}

	.open:disabled {
		opacity: 0.55;
		cursor: default;
	}

	.open :global(svg) {
		color: var(--color-dim);
	}

	.open:hover :global(svg) {
		color: var(--color-acc);
	}

	.open :global(.mongol) {
		--leading: 1.3;
	}

	/* In the middle of the window, over the page. */
	.list {
		max-width: min(60rem, calc(100vw - 2rem));
		max-height: calc(100dvh - 2rem);
		margin: auto;
		padding: 1.25rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-paper);
		color: var(--color-ink);
		overscroll-behavior: contain;
	}

	.list::backdrop {
		background: var(--color-scrim);
	}

	.list > :global(.segments) {
		gap: 1.25rem 1.5rem;
	}

	.list.one > :global(.segments) {
		column-gap: 0.25rem;
	}

	/* One list, in a window with room for it, under its field, or over it. */
	@supports (position-area: block-end) {
		@media (width >= 48rem) and (height >= 40rem) {
			.one {
				inset: auto;
				justify-self: anchor-center;
				max-height: calc(100% - 1.5rem);
				margin: 0.375rem 1rem;
				position-area: block-end span-all;
				position-try-fallbacks: flip-block;
			}

			.one::backdrop {
				background: none;
			}
		}
	}

	/* Without scripts the field would not say what has been chosen since: all are in sight. */
	@media (scripting: none) {
		.open {
			display: none;
		}

		.list {
			position: static;
			display: block;
			max-width: none;
			max-height: none;
			margin: 0;
			padding: 0.5rem;
			border: 0;
			background: none;
		}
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
