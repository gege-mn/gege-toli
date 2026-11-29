<script lang="ts" generics="T extends string">
	// One choice from a few. Across it is the browser's own select; in the
	// bichig site, whose words cannot stand in a select's list, the choices are
	// radios standing side by side as columns, which arrow keys move between.
	// `quiet` sets those columns on the page itself, not on a grey well, for a
	// row of filters beside other fields.
	import { isVertical } from '#lib/shell/locale.ts';
	import Field from './Field.svelte';
	import Icon from './Icon.svelte';
	import Text from './Text.svelte';
	import { shown, type Label } from './words.ts';

	type Props = {
		label: Label;
		options: readonly { value: T; label: Label }[];
		value?: T;
		name?: string;
		hint?: Label;
		error?: Label;
		optional?: boolean;
		required?: boolean;
		disabled?: boolean;
		onchange?: (value: T) => void;
		/** In the bichig site, the choices with no ground behind them. */
		quiet?: boolean;
		id?: string;
		class?: string;
	};

	let {
		label,
		options,
		value = $bindable(),
		name,
		hint,
		error,
		optional = false,
		required = false,
		disabled = false,
		onchange,
		quiet = false,
		id: given,
		class: className
	}: Props = $props();

	const auto = $props.id();
	const id = $derived(given ?? auto);
	const vertical = isVertical();

	function choose(next: T) {
		value = next;
		onchange?.(next);
	}

	function pick(raw: string) {
		const option = options.find((option) => option.value === raw);
		if (option) choose(option.value);
	}
</script>

{#if vertical}
	<Field {id} {label} {hint} {error} {optional} group class={className}>
		{#snippet children({ invalid })}
			<div class={['choices', invalid && 'invalid', quiet && 'quiet']} {id}>
				{#each options as option (option.value)}
					<label class="choice">
						<input
							type="radio"
							{name}
							value={option.value}
							checked={option.value === value}
							{required}
							{disabled}
							onchange={() => choose(option.value)}
						/>
						<Text of={option.label} centre />
					</label>
				{/each}
			</div>
		{/snippet}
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
					{#each options as option (option.value)}
						<option value={option.value} selected={option.value === value}>
							{shown(option.label)}
						</option>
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
		display: flex;
		width: 100%;
		min-width: min(14rem, 100%);
	}

	select {
		width: 100%;
		min-height: 2.875rem;
		padding: 0.625rem 2.5rem 0.625rem 0.875rem;
		border: 1px solid var(--color-edge);
		border-radius: var(--radius-md);
		background: var(--color-sheet);
		color: var(--color-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.4;
		appearance: none;
		cursor: pointer;
		transition: border-color 0.18s;
	}

	select:hover {
		border-color: color-mix(in srgb, var(--color-ink) 75%, transparent);
	}

	select:focus-visible {
		border-color: var(--color-acc);
		outline-offset: 0;
		border-radius: var(--radius-md);
	}

	select[aria-invalid='true'] {
		border-color: var(--color-danger);
	}

	.select :global(svg) {
		position: absolute;
		top: 50%;
		right: 0.875rem;
		translate: 0 -50%;
		color: var(--color-dim);
		pointer-events: none;
	}

	/* The bichig site: tall tabs side by side, the chosen one filled. */
	.choices {
		display: flex;
		gap: 0.25rem;
		padding: 0.25rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
	}

	.invalid {
		box-shadow: inset 0 0 0 1px var(--color-danger);
	}

	/* A tall window: a long list of tabs goes on in a second row. */
	@media (height >= 40rem) {
		.choices {
			flex-wrap: wrap;
			max-width: 15.5rem;
		}
	}

	.choice {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0.875rem 0.5rem;
		border-radius: var(--radius-sm);
		color: var(--color-dim);
		font-size: 1rem;
		cursor: pointer;
		transition:
			background-color 0.15s,
			color 0.15s;
	}

	.choice :global(.mongol) {
		--leading: 1.4;
		max-height: 12rem;
	}

	.choice:hover {
		color: var(--color-ink);
	}

	.choice:has(input:checked) {
		background: var(--color-paper);
		box-shadow: inset 0 0 0 1px var(--color-hairline);
		color: var(--color-acc);
	}

	.choice:has(input:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: 2px;
	}

	.choice:has(input:disabled) {
		opacity: 0.45;
		cursor: default;
	}

	.quiet {
		padding: 0;
		background: none;
	}

	.quiet .choice:has(input:checked) {
		background: color-mix(in srgb, var(--color-acc) 8%, transparent);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-acc) 45%, transparent);
	}

	/* The radio itself is the whole tab; its dot is not drawn. */
	.choice input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: inherit;
	}
</style>
