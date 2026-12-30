<script lang="ts">
	// What one works with, on a surface of its own: a step of a form, a setting, what waits to be
	// decided. What one reads stands on the bare page instead. Its title stands over it across, and
	// on the bichig site down its left; what is pressed when it is done comes last, under it across,
	// and there at its right end, where the reading ends.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		/** None where what is in it says it alone, as a decision does. */
		title?: Label;
		/** Of its heading, one under the heading it stands under. */
		level?: 2 | 3;
		id?: string;
		/** Its place among the steps of a form. */
		step?: number;
		/** Its title does not tell it from the others: a screen reader is told its place too. */
		counted?: boolean;
		/** Beside the title: a count, a state, a link. */
		aside?: Snippet;
		children: Snippet;
		/** What is pressed when it is done. */
		foot?: Snippet;
		class?: string;
	};

	const own = $props.id();
	let {
		title,
		level = 2,
		id = own,
		step,
		counted = false,
		aside,
		children,
		foot,
		class: className
	}: Props = $props();

	const vertical = isVertical();
</script>

<svelte:element
	this={title ? 'section' : 'div'}
	class={['panel', vertical ? 'v' : 'h', !title && 'bare', className]}
	aria-labelledby={title ? id : undefined}
>
	{#if title}
		<div class="title">
			{#if step !== undefined}
				<span class="step" aria-hidden="true"><span class="figure">{step}</span></span>
			{/if}
			<svelte:element this={`h${level}`} {id}>
				<Text of={title} />{#if counted && step !== undefined}<span class="vh">
						{` ${step}`}
					</span>{/if}
			</svelte:element>
			{@render aside?.()}
		</div>
	{/if}
	<div class="inside">{@render children()}</div>
	{#if foot}<div class="foot">{@render foot()}</div>{/if}
</svelte:element>

<style>
	/* How much room it asks for among others in a row, and its share of what is left. */
	.panel {
		display: grid;
		flex: var(--share, 1) 1 min(100%, var(--basis, 22rem));
		align-content: start;
		gap: 1.25rem;
		min-width: 0;
		padding: 1.5rem;
		border: 1px solid var(--color-hairline);
		border-radius: var(--radius-xl);
		background: var(--color-sheet);
	}

	.title {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}

	h2,
	h3 {
		--weight: var(--bold);
		margin: 0;
		font-size: 1.375rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	h3 {
		font-size: 1.125rem;
	}

	.step {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		background: var(--color-acc-wash);
		color: var(--color-acc);
		font-size: 0.9375rem;
		font-weight: 600;
		line-height: 1;
	}

	.inside {
		min-width: 0;
	}

	.v {
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-content: stretch;
		gap: 1.25rem;
		padding: 1.25rem;
	}

	.v.bare {
		grid-template-columns: minmax(0, 1fr) auto;
	}

	.v .title {
		flex-direction: column;
		flex-wrap: nowrap;
		justify-content: flex-start;
		gap: 0.75rem;
		min-width: 2.25rem;
	}

	.v :is(h2, h3) :global(.mongol) {
		--down: 16rem;
		--leading: 1.2;
	}

	.v h2 {
		font-size: 1.5rem;
		letter-spacing: 0;
	}

	.v h3 {
		font-size: 1.25rem;
	}

	/* The last of a page of columns: down at its right. */
	.v .foot {
		align-self: end;
	}

	@media (width < 48rem) {
		.panel {
			padding: 1.125rem 1rem;
		}

		.v {
			grid-template-columns: auto minmax(0, 1fr);
			gap: 1rem 0.875rem;
			padding: 1rem 0.875rem;
		}

		.v.bare {
			grid-template-columns: minmax(0, 1fr);
		}

		.v .foot {
			grid-column: 1 / -1;
			justify-self: end;
		}
	}
</style>
