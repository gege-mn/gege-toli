<script lang="ts" generics="T extends string">
	// One choice from a few, all of them in sight: radios that look as the tabs of a list do, the
	// chosen one with a line under it, and on the bichig site, where they are columns, at its left.
	// Many are told apart by groups, each under its name.
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import { spoken, type Choice, type ChoiceGroup, type Label } from './words.ts';

	type Props = {
		options: readonly Choice<T>[];
		/** More to choose from, after `options`. */
		groups?: readonly ChoiceGroup<T>[];
		value?: T;
		/** What is chosen (read out), where no legend says it. */
		label?: Label;
		/** What it posts under; without a name it posts nothing. */
		name?: string;
		required?: boolean;
		disabled?: boolean;
		onchange?: (value: T, event: Event & { currentTarget: HTMLInputElement }) => void;
		id?: string;
	};

	let {
		options,
		groups = [],
		value = $bindable(),
		label,
		name,
		required = false,
		disabled = false,
		onchange,
		id
	}: Props = $props();

	const own = $props.id();
	const vertical = isVertical();
</script>

{#snippet choices(list: readonly Choice<T>[])}
	{#each list as option (option.value)}
		<label class={[value === option.value && 'on']}>
			<!-- form points at no form, so the form around it does not post a choice with no name -->
			<input
				type="radio"
				name={name ?? own}
				form={name ? undefined : `${own}-none`}
				value={option.value}
				bind:group={value}
				{required}
				{disabled}
				onchange={(event) => onchange?.(option.value, event)}
			/>
			<Text of={option.label} centre />
		</label>
	{/each}
{/snippet}

<div
	{id}
	class={['segments', vertical ? 'v' : 'h']}
	role={label ? 'radiogroup' : undefined}
	aria-label={label && spoken(label)}
>
	{@render choices(options)}
	{#each groups as group, i (i)}
		<div class="group" role="group" aria-label={spoken(group.label)}>
			<span class="of" aria-hidden="true"><Text of={group.label} centre /></span>
			<div class="set">{@render choices(group.options)}</div>
		</div>
	{/each}
</div>

<style>
	.segments {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
	}

	.group,
	.set {
		display: contents;
	}

	.of {
		flex-basis: 100%;
		margin-top: 0.5rem;
		color: var(--color-dim);
		font-size: 0.9375rem;
	}

	label {
		position: relative;
		isolation: isolate;
		padding-block: 0.375rem;
		border-bottom: 2px solid transparent;
		color: var(--color-dim);
		font-weight: 500;
	}

	label:not(.on):hover {
		color: var(--color-acc);
	}

	.on {
		border-color: var(--color-acc);
		color: var(--color-ink);
	}

	/* The radio lies over all of its words, and taller, for a finger; its dot is not drawn. */
	input {
		position: absolute;
		z-index: 1;
		inset: -0.25rem 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label:has(input:focus-visible) {
		outline: 2px solid var(--color-acc);
		outline-offset: 2px;
	}

	label:has(input:disabled) {
		opacity: 0.45;
	}

	input:disabled {
		cursor: default;
	}

	.v {
		align-items: flex-start;
		gap: 0.75rem 0.25rem;
	}

	.v label {
		min-width: 2.5rem;
		min-height: 2.75rem;
		padding: 0 0.375rem 0 0.5rem;
		border-bottom: 0;
		border-left: 2px solid transparent;
		font-size: 1.1875rem;
		font-weight: 400;
	}

	.v .on {
		border-color: var(--color-acc);
	}

	/* Its name at the left of what it holds. */
	.v .group {
		display: grid;
		grid-template-columns: auto minmax(0, auto);
		gap: 0.25rem;
	}

	.v .set {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: inherit;
	}

	.v .of {
		margin: 0;
		font-size: 1.0625rem;
	}

	.v input {
		inset: 0;
	}

	.v :global(.mongol) {
		--leading: 1.3;
	}
</style>
