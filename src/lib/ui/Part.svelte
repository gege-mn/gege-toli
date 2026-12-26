<script lang="ts">
	// A part of a page under its title: over it across, and on the bichig site standing down its
	// left edge, as a title stands on the spine of a book, with the part itself at its right.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		title: Label;
		/** Of its heading, one under the heading it stands under. */
		level?: 2 | 3 | 4;
		/** A small, quiet title, for a part of a part. */
		small?: boolean;
		id?: string;
		/** Beside the title: a count, a link to the whole of it. */
		aside?: Snippet;
		children: Snippet;
		class?: string;
	};

	const own = $props.id();
	let {
		title,
		level = 2,
		small = false,
		id = own,
		aside,
		children,
		class: className
	}: Props = $props();

	const vertical = isVertical();
</script>

<section class={['part', vertical ? 'v' : 'h', small && 'small', className]} aria-labelledby={id}>
	<div class="title">
		<svelte:element this={`h${level}`} {id}><Text of={title} /></svelte:element>
		{@render aside?.()}
	</div>
	<div class="inside">{@render children()}</div>
</section>

<style>
	.title {
		display: flex;
		align-items: baseline;
		gap: 0.25rem 1rem;
	}

	h2,
	h3,
	h4 {
		--weight: var(--bold);
		margin: 0;
		color: var(--color-ink);
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	:is(h2, h3, h4)::first-letter {
		text-transform: uppercase;
	}

	.small :is(h2, h3, h4) {
		--weight: 400;
		color: var(--color-dim);
		font-size: 0.9375rem;
		font-weight: 500;
		letter-spacing: 0;
	}

	.h {
		display: grid;
		gap: 1rem;
	}

	.h.small {
		gap: 0.625rem;
	}

	.h .title {
		flex-wrap: wrap;
	}

	.v {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: clamp(0.75rem, 2vw, 1.5rem);
	}

	.v .title {
		flex-direction: column;
		align-items: center;
		min-width: 1.75rem;
	}

	.v .title :global(.mongol) {
		--leading: 1.25;
		max-height: 22rem;
	}

	.v.small :is(h2, h3, h4) {
		font-size: 1.0625rem;
	}

	.inside {
		min-width: 0;
	}
</style>
