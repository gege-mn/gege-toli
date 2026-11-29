<script lang="ts">
	// What a page is: its heading, what it does, and a quieter note. Columns in
	// the vertical site, lines in the horizontal one, at titem's sizes: a
	// bichig heading is a column of 1.875–2.75rem, never a display word.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons.ts';
	import Text from './Text.svelte';
	import type { Label } from './words.ts';

	type Props = {
		heading: Label;
		/** What the page does, in a line or two. */
		about?: Label;
		/** A quieter line under it, with an icon. */
		note?: Label;
		noteIcon?: IconName;
		/** What follows, such as a caution or the page's field. */
		children?: Snippet;
	};

	let { heading, about, note, noteIcon = 'info', children }: Props = $props();

	const vertical = isVertical();
</script>

<header class={['head', vertical ? 'v' : 'h']}>
	<h1><Text of={heading} /></h1>
	{#if about}<p class="about"><Text of={about} /></p>{/if}
	{#if note}
		<p class="note">
			<Icon name={noteIcon} size={16} />
			<Text of={note} />
		</p>
	{/if}
	{@render children?.()}
</header>

<style>
	.head {
		display: flex;
	}

	h1,
	p {
		margin: 0;
	}

	h1 {
		font-weight: 600;
		letter-spacing: -0.02em;
		line-height: 1.1;
	}

	.about {
		color: var(--color-ink);
	}

	.note {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-dim);
	}

	.note :global(svg) {
		flex: none;
	}

	.h {
		flex-direction: column;
		gap: 0.5rem;
	}

	.h h1 {
		font-size: clamp(1.75rem, 3.5vw, 2.5rem);
	}

	.h .about {
		max-width: 46rem;
		font-size: 1.0625rem;
		line-height: 1.5;
	}

	.h .note {
		font-size: 0.875rem;
	}

	.v {
		flex: none;
		align-items: flex-start;
		gap: 0.875rem;
		max-height: 100%;
		padding-top: 0.25rem;
	}

	.v h1 {
		--leading: 1.2;
		font-size: clamp(1.875rem, 3.4vw, 2.75rem);
		font-weight: 400;
		letter-spacing: 0;
		white-space: nowrap;
	}

	.v .about {
		--leading: 1.5;
		max-height: 100%;
		font-size: 1.0625rem;
	}

	.v .note {
		--leading: 1.5;
		flex-direction: column;
		max-height: 100%;
		font-size: 0.9375rem;
	}

	.v :global(.mongol) {
		max-height: calc(var(--room) - 0.75rem);
	}

	@media (width < 40rem) {
		.v h1 {
			font-size: 1.75rem;
		}

		.v .about,
		.v .note {
			font-size: 0.9375rem;
		}
	}

	/* A phone on its side: a long heading goes on in a second column. */
	@media (height < 34rem) {
		.v h1 {
			font-size: 1.75rem;
			white-space: normal;
		}
	}
</style>
