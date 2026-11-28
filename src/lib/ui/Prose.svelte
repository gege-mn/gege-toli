<script lang="ts">
	// A long text written across (the site's own texts, from its Markdown
	// renderer), set for reading: a measure, headings, lists, quotes. On the
	// bichig canvas the same text stays across, in blocks that run down a
	// column and on to the next one to the right, the way the canvas reads, so
	// nothing scrolls inside the page.
	import type { Snippet } from 'svelte';
	import { isVertical } from '#lib/shell/locale.ts';

	type Props = {
		/** HTML from `renderMarkdown`, which escapes everything it is given. */
		html: string;
		/** The text's language, when it is not the page's. */
		lang?: string;
		/** Blocks put before the text, in the same flow. */
		children?: Snippet;
		/**
		 * The text is itself bichig: it is set in the script's own columns, down
		 * and on to the right, rather than in blocks laid across.
		 */
		columns?: boolean;
		class?: string;
		'aria-hidden'?: boolean;
	};

	let {
		html,
		lang,
		children,
		columns = false,
		class: className,
		'aria-hidden': hidden
	}: Props = $props();

	const vertical = isVertical();
</script>

<div
	class={['prose', columns ? 'columns mongol' : vertical && 'upright', className]}
	{lang}
	aria-hidden={hidden}
>
	{@render children?.()}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- the site's own Markdown, escaped by its renderer -->
	{@html html}
</div>

<style>
	.prose {
		max-width: 40rem;
		color: var(--color-ink);
		font-size: 1.0625rem;
		line-height: 1.7;
		overflow-wrap: break-word;
	}

	.prose > :global(*) {
		margin: 0;
	}

	.prose > :global(* + *) {
		margin-top: 1.1em;
	}

	.prose :global(h2) {
		margin-top: 2.4em;
		font-size: var(--text-xl);
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.3;
		scroll-margin-top: calc(var(--bar) + 1rem);
	}

	.prose :global(h3) {
		margin-top: 1.8em;
		font-size: var(--text-lg);
		font-weight: 600;
		line-height: 1.35;
		scroll-margin-top: calc(var(--bar) + 1rem);
	}

	.prose :global(:is(h2, h3) + *) {
		margin-top: 0.6em;
	}

	.prose :global(:is(ul, ol)) {
		padding-left: 1.4em;
	}

	/* The reset leaves lists without their marks. */
	.prose :global(ul) {
		list-style: disc;
	}

	.prose :global(ol) {
		list-style: decimal;
	}

	.prose :global(li + li) {
		margin-top: 0.45em;
	}

	.prose :global(li::marker) {
		color: var(--color-dim);
	}

	.prose :global(strong) {
		font-weight: 650;
	}

	.prose :global(a) {
		color: var(--color-acc);
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--color-acc) 35%, transparent);
		text-underline-offset: 0.18em;
		transition: text-decoration-color 0.15s;
	}

	.prose :global(a:hover) {
		text-decoration-color: currentColor;
	}

	.prose :global(blockquote) {
		margin-inline: 0;
		padding: 0.75rem 1rem;
		border-left: 2px solid var(--color-acc);
		border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
		background: var(--color-wash);
	}

	.prose :global(code) {
		padding: 0.1em 0.3em;
		border-radius: 0.25rem;
		background: var(--color-wash);
		font-family: var(--font-mono);
		font-size: 0.875em;
	}

	.prose :global(pre) {
		padding: 0.875rem 1rem;
		border-radius: var(--radius-md);
		background: var(--color-wash);
		overflow-x: auto;
	}

	.prose :global(pre code) {
		padding: 0;
		background: none;
	}

	.prose :global(hr) {
		border: 0;
		border-top: 1px solid var(--color-hairline);
	}

	/* Bichig in its own columns: blocks follow one another to the right, as
	   the script advances, each as tall as the page lets it be. Logical
	   margins keep the spacing of the text across. The face has one weight,
	   so what is bold across stands apart by its colour; links are never
	   underlined in a column, where a rule reads as a stray stroke. */
	.columns {
		--leading: 1.75;
		flex: none;
		max-width: none;
		height: 100%;
		font-size: 1.0625rem;
		line-height: var(--leading);
	}

	.columns > :global(*),
	.columns :global(:is(h2, h3, li)) {
		margin: 0;
	}

	.columns > :global(* + *) {
		margin-block-start: 0.9em;
	}

	.columns :global(h2) {
		margin-block-start: 1.75em;
		color: var(--color-acc);
		font-size: 1.3125rem;
		font-weight: 400;
		letter-spacing: 0;
	}

	.columns :global(h2 + *) {
		margin-block-start: 0.5em;
	}

	.columns :global(strong) {
		color: var(--color-acc);
		font-weight: 400;
	}

	.columns :global(em) {
		font-style: normal;
	}

	.columns :global(a) {
		text-decoration: none;
	}

	.columns :global(:is(ul, ol)) {
		padding: 0;
		padding-inline-start: 1.25em;
	}

	.columns :global(li + li) {
		margin-block-start: 0.35em;
		margin-top: 0;
	}

	.columns :global(blockquote) {
		padding: 0.75rem 0.5rem;
		border-left: 0;
		border-block-start: 2px solid var(--color-acc);
		border-radius: 0;
	}

	@media (width < 40rem) {
		.columns {
			font-size: 1rem;
		}
	}

	/* On the canvas: the box is a vertical one whose lines run down and
	   advance to the right, so its blocks fill a column top to bottom, then
	   start the next; each block is set across inside. In this box the gap
	   between blocks down a column is `column-gap`, between columns `row-gap`. */
	.upright {
		--measure: min(23rem, calc(100vw - var(--rail) - 3 * var(--space)));
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		align-items: flex-start;
		column-gap: 0.85rem;
		row-gap: clamp(1.75rem, 3vw, 2.75rem);
		max-width: none;
		height: 100%;
		font-size: 1rem;
		line-height: 1.6;
		writing-mode: vertical-lr;
	}

	.upright > :global(*),
	.upright :global(:is(ul, ol) > li) {
		inline-size: var(--measure);
		/* A block cannot be split between columns. One taller than a column
		   scrolls within itself, with a scrollbar to say so, rather than run
		   off the foot of the page unseen. */
		max-block-size: 100%;
		overflow-y: auto;
		margin: 0;
		writing-mode: horizontal-tb;
	}

	/* In a short window a column is short: wider blocks are fewer lines tall. */
	@media (height < 34rem) {
		.upright {
			--measure: min(34rem, calc(100vw - var(--rail) - 3 * var(--space)));
		}
	}

	.upright > :global(* + *),
	.upright :global(:is(h2, h3) + *) {
		margin: 0;
	}

	/* A heading leaves room before the block that follows its section's end. */
	.upright :global(:is(h2, h3)) {
		margin-block-start: 0.9rem;
		scroll-margin: 0;
	}

	/* A long list would run off the foot of a column, so its items flow on
	   their own; the bullet is drawn, since the list box is gone. */
	.upright :global(:is(ul, ol)) {
		display: contents;
	}

	.upright :global(ol) {
		counter-reset: item;
	}

	.upright :global(:is(ul, ol) > li) {
		position: relative;
		padding-left: 1.1em;
	}

	.upright :global(ol > li) {
		padding-left: 1.6em;
		counter-increment: item;
	}

	.upright :global(ul > li::before) {
		content: '•';
		position: absolute;
		left: 0.2em;
		color: var(--color-dim);
	}

	.upright :global(ol > li::before) {
		content: counter(item) '.';
		position: absolute;
		left: 0;
		color: var(--color-dim);
		font-variant-numeric: tabular-nums;
	}
</style>
